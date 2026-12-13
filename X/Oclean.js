// Oclean SignIn only - Stash V2.0
(function () {
  const title = 'Oclean 每日签到';
  function log(s) { console.log('[Oclean 签到] ' + s); }
  function finish(s) { log(s); try { $notification.post(title, s, ''); } finally { $done(); } }
  const member = $persistentStore.read('Oclean');
  if (!member) return finish('未找到 Cookie');
  const body = 'action=SignIn&SignInSource=2&clientType=2';
  log('POST ' + body + '; Cookie 已读取');
  try {
    $httpClient.post({
      url: 'https://mall.oclean.com/API/VshopProcess.ashx',
      headers: {'Cookie': 'Shop-Member=' + member, 'Content-Type': 'application/x-www-form-urlencoded'},
      body: body
    }, function (err, res, data) {
      if (err) return finish('网络请求失败（详情省略）');
      const status = res && (res.status || res.statusCode);
      log('HTTP ' + status);
      if (Number(status) !== 200) return finish('HTTP 请求异常');
      let r;
      try { r = typeof data === 'string' ? JSON.parse(data) : data; } catch (_) { return finish('非 JSON 响应'); }
      if (!r || typeof r !== 'object') return finish('响应格式异常');
      const code = String(r.Code);
      const message = typeof r.Message === 'string' ? r.Message : '';
      const safeMessage = /^(已经签到过了|今日已签到|签到成功|未登录|请登录|登录失效|登录过期|action不能为空|活动已经结束！)[！。!]?$/i.test(message) ? message : '其他响应（正文省略）';
      log(JSON.stringify({Status: ['OK','NO'].includes(r.Status) ? r.Status : '未知', Code: /^\d+$/.test(code) ? code : '未知', Message: safeMessage, DataType: typeof r.Data}));
      if (r.Status === 'OK' && (code === '3' || /已经签到|已签到/.test(message))) return finish('今日已经签到，无需重复执行');
      if (r.Status === 'OK' && (code === '1' || /签到成功/.test(message))) return finish('服务器返回签到成功（积分请以账户为准）');
      if (/未登录|请登录|登录失效|登录过期/.test(message)) return finish('登录凭证可能失效');
      return finish('签到结果未确认：' + safeMessage);
    });
  } catch (_) { finish('请求启动失败'); }
})();
