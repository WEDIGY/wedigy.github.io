// Deploy in the owner's Google Apps Script project. No recipient or secret belongs in this repository.
const MAX_UPLOAD = 5 * 1024 * 1024;
const MAX_DAILY_REPORTS = 20;
const MIN_INTERVAL_MS = 2500;
const TYPES = ['실제 견적','신규 웨딩홀','기존 정보 수정'];
const SDM_TYPES = ['실제 견적','신규 업체','기존 정보 수정'];
const SDM_CATEGORIES = ['스튜디오','드레스','메이크업','스냅','스드메 패키지'];
function doGet(e) {
  const p = e && e.parameter || {};
  const t = HtmlService.createTemplateFromFile('Report');
  t.sdm = p.form === 'sdm';
  t.correction = !t.sdm && p.type === 'correction';
  t.region = t.correction ? String(p.region || '').slice(0,80) : '';
  t.hall = t.correction ? String(p.hall || '').slice(0,120) : '';
  return t.evaluate()
    .setTitle(t.sdm ? '웨디지 스드메·스냅 정보 제보' : '웨디지 실제 견적 제보')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function startReport() {
  const token = Utilities.getUuid();
  CacheService.getScriptCache().put('report:' + token, String(Date.now()), 900);
  return token;
}
function fail_(message) { throw new Error(message); }
function text_(value, max, required) {
  const s = String(value == null ? '' : value).trim();
  if ((required && !s) || s.length > max || /[\u0000\u0001-\u0008\u000b\u000c\u000e-\u001f]/.test(s)) fail_('입력 항목을 확인해 주세요.');
  return s;
}
function number_(value, max, floor) {
  const s = String(value == null ? '' : value).trim();
  if (!s) return '';
  if (!/^\d+$/.test(s) || Number(s) < floor || Number(s) > max) fail_('금액 또는 인원을 확인해 주세요.');
  return s;
}
function checkUpload_(blob) {
  if (!blob || typeof blob.getBytes !== 'function') fail_('증빙 자료를 반드시 첨부해 주세요.');
  const bytes = blob.getBytes();
  if (!bytes.length || bytes.length > MAX_UPLOAD) fail_('증빙 자료는 5MB 이하 파일만 첨부할 수 있습니다.');
  // Only the header is needed; Apps Script returns signed byte values for some files.
  const b = Array.prototype.slice.call(bytes, 0, 8).map(x => x & 255);
  let mime = '', ext = '';
  if (bytes.length > 5 && b[0]===37 && b[1]===80 && b[2]===68 && b[3]===70 && b[4]===45) {mime='application/pdf';ext='pdf';}
  else if (bytes.length > 8 && [137,80,78,71,13,10,26,10].every((x,i)=>b[i]===x)) {mime='image/png';ext='png';}
  else if (bytes.length > 3 && b[0]===255 && b[1]===216 && b[2]===255) {mime='image/jpeg';ext='jpg';}
  else fail_('PDF, PNG, JPG 파일만 첨부해 주세요.');
  // A valid file can arrive without a MIME type or with a generic/legacy label.
  // Detect the actual format using the header and canonicalize the outgoing attachment.
  const declared = String(blob.getContentType() || '').split(';')[0].trim().toLowerCase();
  const aliases = {'image/x-png':'image/png','image/jpg':'image/jpeg','image/pjpeg':'image/jpeg','application/x-pdf':'application/pdf'};
  const generic = ['', 'application/octet-stream', 'binary/octet-stream'];
  if (!generic.includes(declared) && (aliases[declared] || declared) !== mime) {
    fail_('첨부 파일의 실제 형식과 표시 형식이 다릅니다. PDF, PNG, JPG로 다시 저장해 주세요.');
  }
  return {blob, mime, ext};
}
function submitReport(form) {
  if (!form || typeof form !== 'object' || form.trap || form.consent !== 'yes') fail_('개인정보 안내 및 제출 조건을 확인해 주세요.');
  const token = text_(form.token, 64, true);
  if (!/^[a-f0-9-]{36}$/i.test(token)) fail_('제출 화면을 다시 열어 주세요.');
  const cache = CacheService.getScriptCache();
  const issued = Number(cache.get('report:' + token));
  if (!issued || Date.now()-issued < 1500 || Date.now()-issued > 900000) fail_('제출 화면을 다시 열어 주세요.');
  const type = text_(form.type, 30, true);
  if (form.kind && !['venue','sdm'].includes(form.kind)) fail_('제보 양식을 확인해 주세요.');
  const isSdm = form.kind === 'sdm';
  if (!(isSdm ? SDM_TYPES : TYPES).includes(type)) fail_('제보 유형을 확인해 주세요.');
  const region = text_(form.region, 80, true), hall = text_(isSdm ? form.provider : form.hall, 120, true);
  const category = isSdm ? text_(form.category, 30, true) : '';
  if (isSdm && !SDM_CATEGORIES.includes(category)) fail_('서비스 종류를 확인해 주세요.');
  const product = isSdm ? text_(form.product, 160, false) : '';
  const price = isSdm ? number_(form.price, 100000000, 0) : '';
  const extraPrice = isSdm ? number_(form.extraPrice, 100000000, 0) : '';
  const rental = number_(form.rental, 1000000, 0), meal = number_(form.meal, 10000000, 0), guests = number_(form.guests, 10000, 1);
  const date = text_(form.date, 10, false);
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) fail_('날짜를 확인해 주세요.');
  const details = text_(form.details, 1500, false);
  const attachment = checkUpload_(form.proof);
  const props = PropertiesService.getScriptProperties();
  const recipient = props.getProperty('REPORT_RECIPIENT');
  if (!recipient || !/^[^\s,@]+@[^\s,@]+\.[^\s,@]+$/.test(recipient)) fail_('제보 접수가 아직 준비되지 않았습니다.');
  const id = Utilities.getUuid().slice(0, 12);
  const day = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) fail_('잠시 후 다시 시도해 주세요.');
  try {
    // Recheck the one-time nonce while holding the lock. No arbitrary recipients.
    if (!cache.get('report:' + token)) fail_('이미 사용된 제출 화면입니다. 다시 열어 주세요.');
    const count = props.getProperty('REPORT_DAY') === day ? Number(props.getProperty('REPORT_COUNT')||0) : 0;
    const last = Number(props.getProperty('REPORT_LAST_MS')||0);
    if (count >= MAX_DAILY_REPORTS || MailApp.getRemainingDailyQuota() < 1) fail_('오늘 접수 한도에 도달했습니다. 내일 다시 시도해 주세요.');
    if (Date.now() - last < MIN_INTERVAL_MS) fail_('잠시 후 다시 시도해 주세요.');
    props.setProperties({'REPORT_DAY':day,'REPORT_COUNT':String(count+1),'REPORT_LAST_MS':String(Date.now())});
    cache.remove('report:'+token);
  } finally { lock.releaseLock(); }
  const body = [
    '웨디지 검수 대기 제보 / 접수번호 '+id,
    '양식: '+(isSdm?'스드메·스냅':'웨딩홀'), '유형: '+type, '지역: '+region,
    ...(isSdm ? [
      '업체명: '+hall, '서비스 종류: '+category, '상품명·구성: '+(product||'미입력'),
      '기본 금액(원): '+(price||'미입력'), '추가 비용(원): '+(extraPrice||'미입력'), '상담일: '+(date||'미입력')
    ] : [
      '웨딩홀·홀명: '+hall, '대관료(만원): '+(rental||'미입력'), '성인 식대(원): '+(meal||'미입력'),
      '예식일: '+(date||'미입력'), '보증인원: '+(guests||'미입력')
    ]),
    '추가 정보: '+(details||'미입력'),
    '첨부 견적서는 검수 전에는 공개하지 마세요. 파일에는 개인정보가 남아 있을 수 있습니다.'
  ].join('\n');
  try {
    const file = attachment.blob.copyBlob().setContentType(attachment.mime).setName('wedigy-'+id+'.'+attachment.ext);
    MailApp.sendEmail({to:recipient,subject:'[웨디지 제보] '+(isSdm?'[스드메·스냅] ':'')+id,body:body,attachments:[file]});
  } catch (err) {
    // Do not return internal service errors or retry automatically (ambiguous outcomes).
    fail_('메일 전달 완료를 확인하지 못했습니다. 새로고침 후 잠시 뒤 다시 제출해 주세요.');
  }
  return {ok:true,id:id};
}
