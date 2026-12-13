// Oclean Stash V3.0 V2 — based on API parameters documented by zZPiglet
// https://github.com/zZPiglet/Task/blob/master/Oclean/Oclean.js
// Cron only. Existing persistent key: Oclean.
// 付费转盘会消耗积分，仅在明确需要时改为 true。
const ENABLE_PAID_DRAW = false;
const KEY = 'Oclean';
const SIGN = 'https://mall.oclean.com/API/VshopProcess.ashx';
const DRAW = 'https://mall.oclean.com/api/VshopProcess.ashx?action=ActivityDraw';
function log(s) { console.log('[Oclean V3.0 V2] ' + s); }
function post(url, body, cookie) {
  return new Promise((resolve, reject) => {
    $httpClient.post({url, headers: {'Cookie': 'Shop-Member=' + cookie, 'Content-Type': 'application/x-www-form-urlencoded'}, body}, (err, res, data) => {
      try {
        if (err) throw new Error('网络请求失败');
        const status = Number(res && (res.status || res.statusCode));
        log('HTTP ' + status);
        if (!(status >= 200 && status < 300)) throw new Error('HTTP ' + status);
        const r = JSON.parse(data);
        if (!r || typeof r !== 'object') throw new Error('响应格式异常');
        const d = r.Data && typeof r.Data === 'object' ? r.Data : {};
        log(JSON.stringify({Status:r.Status, Code:r.Code, Message:r.Message, DataType:typeof r.Data, Msg:d.Msg, AwardGrade:d.AwardGrade, AwardSubName:d.AwardSubName, points:d.points, integral:d.integral}));
        resolve(r);
      } catch(e) { reject(e); }
    });
  });
}
async function run() {
  const cookie = $persistentStore.read(KEY);
  if (!cookie) { $notification.post('欧可林', '缺少 Cookie', '请检查持久化键 Oclean'); return; }
  let draw = '已关闭（付费抽奖）', sign = '未知';
  log('Cookie 已读取');
  if (ENABLE_PAID_DRAW) try {
    log('开始普通抽奖');
    const r = await post(DRAW, 'ActivityId=9&clientType=2', cookie);
    const d = r.Data && typeof r.Data === 'object' ? r.Data : {};
    draw = r.Status === 'OK' ? [d.Msg || r.Message || '接口返回成功', d.AwardSubName].filter(Boolean).join('：') : (r.Message || '抽奖未成功');
  } catch(e) { draw = '抽奖异常：' + e.message; }
  log('抽奖：' + draw);
  try {
    log('开始签到');
    const r = await post(SIGN, 'action=SignIn&SignInSource=2&clientType=2', cookie);
    const d = r.Data && typeof r.Data === 'object' ? r.Data : {};
    const code = String(r.Code);
    if (r.Status === 'OK' && (code === '2' || code === '3' || /已经签到|已签到/.test(r.Message || ''))) sign = '今日已签到';
    else if (r.Status === 'OK' && code === '1') { sign = '签到成功'; if (d.points != null) sign += '，获得 ' + d.points + ' 积分'; }
    else sign = r.Message || '签到结果未知';
    if (d.integral != null) sign += '，累计 ' + d.integral + ' 积分';
  } catch(e) { sign = '签到异常：' + e.message; }
  log('签到：' + sign);
  try {
    $notification.post('欧可林每日任务', '签到：' + sign, '抽奖：' + draw);
  } catch(e) { log('通知异常：' + e.message); }
}
let finished = false;
function finish() {
  if (finished) return;
  finished = true;
  log('任务结束，调用 $done({})');
  $done({});
}
run().then(finish, function(e) {
  log('任务异常：' + e.message);
  finish();
});
