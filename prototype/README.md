# 石嘴山智慧服务门户 · HTML 演示原型

由 Google Stitch 项目 `8369730264431466060` 导出的页面组装而成，可在浏览器中点击演示。

## 打开方式

在本目录启动静态服务后访问首页：

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

然后打开 `http://127.0.0.1:8765/`。

也可直接打开 `index.html`。建议使用本地静态服务，避免部分浏览器限制本地脚本。

## 演示入口

- `index.html`：全站导航索引，可直达各业务页
- `screens/gov-portal-home/ShizuishanPortalHome.html`：政务门户首页
- `screens/gov-portal-auth/UnifiedAuth.html`：四类角色登录分流
- `screens/mobile-wechat-push/WeChatPolicyPush.html`：微信移动端

右下角「演示导航」可随时返回索引、门户、登录页和移动端。
