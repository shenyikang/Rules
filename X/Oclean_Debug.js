// Oclean Stash diagnostic implementation; endpoints from zZPiglet/Task.
const KEY = 'Oclean';
const BASE = 'https://mall.oclean.com/API/VshopProcess.ashx';
const DRAW = true;
let secret = '';
function log(s) { console.log('[Oclean Debug] ' + s); }
function notify(s) { $notification.post('Oclean Debug', s, '详情见控制台'); }
function safe(v) {
  return JSON.stringify(v, (k,x) => /cookie|token|member|authorization|password|phone|mobile|email|openid|userid|unionid|session|address|name|account|avatar|secret/i.test(k) ? '[REDACTED]' : x).split(secret || '\u0000').join('[REDACTED]').slice(0,4000);
}
function capture() {
  const h = $request.headers || {};
  const k = Object.keys(h).find(x => x.toLowerCase() === 'cookie');
  const m = String(k ? h[k] : '').match(/(?:^|;\s*)Shop-Member=([^;]+)/i);
  if (!m) { log('请求已匹配，但未找到 Shop-Member'); return; }
  secret = m[1].trim();
  const old = $persistentStore.read(KEY);
  const ok = $persistentStore.write(secret, KEY);
  log('Cookie ' + (ok ? (old === secret ? '已存在' : '保存成功') : '保存失败'));
  if (old !== secret || !ok) notify(ok ? 'Cookie 保存成功' : 'Cookie 保存失败');
}
function post(label,url,body) {
  return new Promise(resolve => {
    try {
      $httpClient.post({url,headers:{Cookie:'Shop-Member='+secret,'Content-Type':'application/x-www-form-urlencoded'},body},(err,res,data)=>{
        try {
          log(label+' HTTP '+(res ? (res.status || res.statusCode || '未知') : '无响应'));
          if(err) { log(label+' 网络错误（详情省略）'); return resolve(null); }
          let r;
          try { r=typeof data==='string'?JSON.parse(data):data; } catch(e) { log(label+' 非 JSON 响应，长度 '+String(data||'').length+'，正文省略'); return resolve(null); }
          if (!r || typeof r!=='object') { log(label+' 空或非对象响应'); return resolve(null); }
          log(label+' 响应 '+safe(r));
          resolve(r);
        } catch(e) { log(label+' 回调处理异常'); resolve(null); }
      });
    } catch(e) { log(label+' 请求启动失败'); resolve(null); }
  });
}
async function main() {
  if(typeof $request!=='undefined') { capture(); return; }
  secret=$persistentStore.read(KEY)||'';
  if(!secret) { log('未找到 Cookie'); notify('请打开 App 活动页面获取 Cookie'); return; }
  log('已读取 Cookie，开始签到');
  const r=await post('签到',BASE,'action=SignIn&SignInSource=2&clientType=2');
  if(r && r.Status==='OK' && String(r.Code)==='1') { notify('签到成功'); log('签到成功'); }
  else if(r && r.Status==='OK' && String(r.Code)==='2') { notify('重复签到'); log('重复签到'); }
  else { notify('签到未确认成功，请检查响应'); return; }
  if(DRAW) {
    const d=await post('抽奖','https://mall.oclean.com/api/VshopProcess.ashx?action=ActivityDraw','ActivityId=9&clientType=2');
    log(d && d.Status==='OK' && d.Data ? '抽奖返回成功状态' : '抽奖未确认成功，不影响签到');
  }
}
main().catch(()=>{log('脚本执行异常');}).finally(()=>{$done({});});
