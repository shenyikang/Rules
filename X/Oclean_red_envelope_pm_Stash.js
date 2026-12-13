// Oclean red envelope - Stash diagnostic edition
// Based on the API parameters documented in zZPiglet/Task.
(function () {
  const redId = 2;
  const title = 'Oclean ' + (redId === 1 ? '上午红包' : '晚上红包');
  const cookie = $persistentStore.read('Oclean');
  function notify(subtitle, detail) {
    console.log('[' + title + '] ' + subtitle + ' ' + detail);
    $notification.post(title, subtitle, detail);
  }
  function safe(value) {
    return String(value == null ? '' : value).split(cookie || '\u0000').join('[REDACTED]').slice(0, 300);
  }
  if (!cookie) {
    notify('未找到 Cookie', '请检查 Oclean 持久化数据');
    $done(); return;
  }
  const body = 'action=GrabEveryDayPoint&redId=' + redId + '&clientType=2';
  const options = {
    url: 'https://mall.oclean.com/API/VshopProcess.ashx',
    headers: { 'Cookie': 'Shop-Member=' + cookie, 'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/json' },
    body: body
  };
  console.log('[' + title + '] POST ' + body + '; Cookie 已读取');
  try {
    $httpClient.post(options, function (error, response, data) {
      try {
        if (error) { notify('网络请求失败', '请检查网络或超时情况'); return; }
        const status = response && (response.status || response.statusCode);
        console.log('[' + title + '] HTTP ' + status);
        const result = JSON.parse(data);
        if (!result || typeof result !== 'object') { notify('响应异常', '不是预期 JSON 对象'); return; }
        const point = result.Data && result.Data.Point;
        const summary = {Status: safe(result.Status), Code: safe(result.Code), Message: safe(result.Message), Point: typeof point === 'number' ? point : undefined, DataType: typeof result.Data};
        console.log('[' + title + '] ' + JSON.stringify(summary));
        if (status && (status < 200 || status >= 300)) { notify('HTTP 异常', String(status)); return; }
        if (result.Status === 'OK' && point != null && /^\d+(\.\d+)?$/.test(String(point))) {
          notify('红包成功', '获得 ' + point + ' 积分');
        } else if (result.Status === 'OK') {
          notify('接口返回 OK', '未确认奖励积分：' + safe(result.Message));
        } else {
          notify('红包未成功', safe(result.Message) || '请查看控制台');
        }
      } catch (e) { notify('响应解析异常', '请检查接口返回格式'); }
      finally { $done(); }
    });
  } catch (e) { notify('请求启动失败', '请检查脚本环境'); $done(); }
})();
