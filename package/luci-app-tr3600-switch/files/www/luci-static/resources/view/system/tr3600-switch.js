'use strict';
'require view';
'require form';
'require uci';
'require fs';
'require ui';

function addActions(o, customActions) {
	o.value('none', '无动作');
	o.value('clash_rule', 'Mihomo / Clash API：切换为「规则分流 (rule)」');
	o.value('clash_direct', 'Mihomo / Clash API：切换为「全部直连 (direct)」');
	o.value('clash_global', 'Mihomo / Clash API：切换为「全局代理 (global)」');
	o.value('proxy_start', '代理服务：启动（自动识别 Nikki / HomeProxy / OpenClash / PassWall）');
	o.value('proxy_stop', '代理服务：停止');
	o.value('wifi_all_on', 'Wi-Fi：开启全部无线');
	o.value('wifi_all_off', 'Wi-Fi：关闭全部无线');
	o.value('wifi_5g_on', 'Wi-Fi：仅开启 5G 无线');
	o.value('wifi_5g_off', 'Wi-Fi：仅关闭 5G 无线');
	o.value('tailscale_up', 'Tailscale：启动连接 (tailscale up)');
	o.value('tailscale_down', 'Tailscale：断开连接 (tailscale down)');
	o.value('cpu_perf', 'CPU：性能满频模式 (performance)');
	o.value('cpu_schedutil', 'CPU：动态节能模式 (schedutil)');
	if (customActions && customActions.length) {
		customActions.forEach(function(item) {
			o.value('custom:' + item.id, '自定义脚本：' + item.name);
		});
	}
}

return view.extend({
	load: function() {
		return Promise.all([
			uci.load('tr3600_switch'),
			L.resolveDefault(fs.read('/sys/kernel/debug/gpio'), ''),
			L.resolveDefault(fs.list('/sys/class/leds'), [])
		]);
	},

	render: function(data) {
		var gpioText = data[1] || '';
		var leds = data[2] || [];
		var statusText = '未检测到物理开关 GPIO';
		var statusColor = '#888';

		var m = gpioText.match(/gpio-\d+\s+\([^)]*(?:mode|switch|vpn)[^)]*\)\s+in\s+(hi|lo)([^\n]*)/);
		if (m) {
			var activeLow = (m[2] || '').indexOf('ACTIVE LOW') !== -1;
			var isOn = activeLow ? (m[1] === 'lo') : (m[1] === 'hi');
			if (isOn) {
				statusText = '开启位置（ON / pressed）';
				statusColor = '#16a34a';
			} else {
				statusText = '关闭位置（OFF / released）';
				statusColor = '#64748b';
			}
		}

		var customActions = [];
		uci.sections('tr3600_switch', 'custom_action', function(sec) {
			customActions.push({
				id: sec['.name'],
				name: sec.name || sec['.name']
			});
		});

		var map = new form.Map('tr3600_switch', '机身开关控制',
			'为 Cudy TR3600 / TR3000 及兼容 OpenWrt 便携路由的侧边物理拨动开关（BTN_0）自定义触发动作。');

		var sStatus = map.section(form.TypedSection);
		sStatus.render = function() {
			return E('div', { 'class': 'cbi-section' }, [
				E('div', { 'class': 'cbi-value' }, [
					E('label', { 'class': 'cbi-value-title' }, '当前物理开关位置'),
					E('div', { 'class': 'cbi-value-field', 'style': 'padding-top:6px;display:flex;gap:12px;align-items:center;flex-wrap:wrap;' }, [
						E('span', { 'style': 'font-weight:600;color:' + statusColor }, statusText),
						E('button', {
							'class': 'cbi-button cbi-button-action',
							'click': ui.createHandlerFn(this, function() {
								return fs.exec('/usr/libexec/tr3600-switch-run', ['on']).then(function() {
									ui.addNotification(null, E('p', '已触发测试「开启」动作'), 'info');
								});
							})
						}, '测试开启动作'),
						E('button', {
							'class': 'cbi-button cbi-button-neutral',
							'click': ui.createHandlerFn(this, function() {
								return fs.exec('/usr/libexec/tr3600-switch-run', ['off']).then(function() {
									ui.addNotification(null, E('p', '已触发测试「关闭」动作'), 'info');
								});
							})
						}, '测试关闭动作')
					])
				])
			]);
		};

		var s = map.section(form.NamedSection, 'main', 'switch', '基本设置');
		s.anonymous = true;
		s.addremove = false;

		var o;
		o = s.option(form.Flag, 'enabled', '启用机身开关');
		o.rmempty = false;

		o = s.option(form.ListValue, 'on_action', '拨到「开启」位置时执行');
		addActions(o, customActions);
		o.default = 'none';

		o = s.option(form.ListValue, 'off_action', '拨到「关闭」位置时执行');
		addActions(o, customActions);
		o.default = 'none';

		o = s.option(form.ListValue, 'proxy_service', '目标代理服务', '选择“启停代理服务”动作时操作的服务，自动识别会依次查找已安装的插件。');
		o.value('auto', '自动识别（Nikki / HomeProxy / OpenClash / PassWall）');
		o.value('nikki', 'Nikki');
		o.value('homeproxy', 'HomeProxy');
		o.value('openclash', 'OpenClash');
		o.value('passwall2', 'PassWall 2');
		o.value('passwall', 'PassWall');
		o.value('mihomo', 'Mihomo');
		o.default = 'auto';

		o = s.option(form.Value, 'clash_api_url', 'Mihomo / Clash API 地址', '用于毫秒级无感切换分流模式（rule / direct / global）。');
		o.default = 'http://127.0.0.1:9090';
		o.placeholder = 'http://127.0.0.1:9090';

		o = s.option(form.Value, 'clash_api_secret', 'API 密钥（Secret）', '未设置密钥时留空即可。');
		o.password = true;
		o.rmempty = true;

		o = s.option(form.Flag, 'led_feedback', '指示灯触发反馈', '拨动开关时闪烁指示灯 1 秒作为确认。');
		o.rmempty = false;

		o = s.option(form.ListValue, 'led_name', '反馈指示灯');
		o.value('auto', '自动选择（优先状态灯）');
		leds.forEach(function(item) {
			if (item && item.name)
				o.value(item.name, item.name);
		});
		o.default = 'auto';
		o.depends('led_feedback', '1');

		o = s.option(form.Flag, 'boot_sync', '开机同步开关位置', '路由器启动完成后，按当前物理开关所处位置自动执行一次对应动作。');
		o.rmempty = false;

		var sc = map.section(form.GridSection, 'custom_action', '自定义动作脚本',
			'在此添加带名称的自定义 Shell 脚本并保存应用后，即可在上方“开启 / 关闭动作”下拉菜单中选择。');
		sc.anonymous = true;
		sc.addremove = true;
		sc.sortable = true;
		sc.nodescriptions = true;

		var co;
		co = sc.option(form.Value, 'name', '动作名称');
		co.rmempty = false;
		co.placeholder = '例如：唤醒台式机 / 重启 AdGuardHome';

		co = sc.option(form.TextValue, 'script', 'Shell 脚本内容');
		co.rows = 6;
		co.monospace = true;
		co.rmempty = false;
		co.modalonly = true;
		co.placeholder = '#!/bin/sh\n# 输入任意要执行的命令，例如：\n# etherwake -i br-lan 60:cf:84:bd:3e:ab';

		return map.render();
	}
});
