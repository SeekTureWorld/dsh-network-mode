// dsh-network-mode — client half (browser settings section)
// @author CN_ZM
window.__ModuleLoader__.load({
	id: "dsh-network-mode",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		//#region runtime helpers
		var __create = Object.create;
		var __defProp = Object.defineProperty;
		var __getOwnPropNames = Object.getOwnPropertyNames;
		var __getProtoOf = Object.getPrototypeOf;
		var __hasOwnProp = Object.prototype.hasOwnProperty;
		var __copyProps = (to, from, except, desc) => {
			if (from && (typeof from === "object" || typeof from === "function")) for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
				key = keys[i];
				if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
					get: ((k) => from[k]).bind(null, key),
					enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
				});
			}
			return to;
		};
		var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
		var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
			value: mod,
			enumerable: true
		}) : target, mod));
		//#endregion
		let react = require("react");
		react = __toESM(react, 1);
		let react_jsx_runtime = require("react/jsx-runtime");

		/** i18n namespace. */
		const NS = "network-mode";
		/** Stable client plugin name (mirrors the host half). */
		const name = "dsh-network-mode";
		/** Services this client plugin needs. */
		const inject = ["slots", "locale"];

		/** REST base (plugin-owned prefix, bypasses the gateway). */
		const API = "/api2/network-mode";

		/** Official --dsw-* alias tokens (mirrors built-in settings sections). */
		const styles = {
			section: {
				display: "flex",
				flexDirection: "column",
				gap: "12px",
				maxWidth: "720px",
				color: "var(--dsw-alias-label-primary)",
				font: "inherit",
			},
			title: {
				margin: 0,
				fontSize: "16px",
				fontWeight: 500,
				lineHeight: "24px",
				color: "var(--dsw-alias-label-primary)",
			},
			description: {
				margin: 0,
				fontSize: "14px",
				lineHeight: "22px",
				color: "var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary))",
			},
			card: {
				display: "flex",
				flexDirection: "column",
				gap: "10px",
				border: "1px solid var(--dsw-alias-border-l2)",
				borderRadius: "12px",
				padding: "14px 16px",
				background: "var(--dsw-alias-bg-layer-1, transparent)",
			},
			row: {
				display: "flex",
				alignItems: "center",
				justifyContent: "space-between",
				gap: "12px",
			},
			rowMain: {
				display: "flex",
				flexDirection: "column",
				gap: "2px",
				minWidth: 0,
				flex: 1,
			},
			rowTitle: {
				fontSize: "14px",
				fontWeight: 500,
				lineHeight: "22px",
				color: "var(--dsw-alias-label-primary)",
			},
			rowDesc: {
				fontSize: "12px",
				lineHeight: "18px",
				color: "var(--dsw-alias-label-secondary)",
			},
			stateLine: {
				display: "flex",
				alignItems: "center",
				gap: "8px",
				fontSize: "13px",
				lineHeight: "20px",
				color: "var(--dsw-alias-label-secondary)",
			},
			stateDot: {
				width: "8px",
				height: "8px",
				borderRadius: "50%",
				flex: "none",
			},
			monoLine: {
				fontFamily: "SF Mono, Consolas, 'Courier New', monospace",
				fontSize: "13px",
				lineHeight: "20px",
				color: "var(--dsw-alias-label-primary)",
			},
			monoHint: {
				fontSize: "11px",
				lineHeight: "16px",
				color: "var(--dsw-alias-label-secondary)",
			},
			message: {
				fontSize: "12px",
				lineHeight: "18px",
				padding: "10px 14px",
				borderRadius: "10px",
			},
			messageInfo: {
				background: "color-mix(in srgb, var(--dsw-alias-state-success-primary, #10b981) 12%, transparent)",
				border: "1px solid color-mix(in srgb, var(--dsw-alias-state-success-primary, #10b981) 40%, transparent)",
				color: "var(--dsw-alias-state-success-primary, #10b981)",
			},
			messageError: {
				background: "color-mix(in srgb, var(--dsw-alias-state-error-primary, #ef4444) 12%, transparent)",
				border: "1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary, #ef4444) 40%, transparent)",
				color: "var(--dsw-alias-state-error-primary, #ef4444)",
			},
			toggle: {
				boxSizing: "border-box",
				position: "relative",
				width: "44px",
				height: "24px",
				flex: "none",
				borderRadius: "999px",
				border: "1px solid",
				padding: 0,
				margin: 0,
				cursor: "pointer",
				font: "inherit",
				transition: "background-color .2s ease, border-color .2s ease",
			},
			toggleKnob: {
				position: "absolute",
				top: "2px",
				left: "2px",
				width: "18px",
				height: "18px",
				borderRadius: "50%",
				background: "#ffffff",
				boxShadow: "0 1px 3px rgba(0,0,0,.35)",
				transition: "transform .2s ease",
			},
			toggleDisabled: {
				opacity: 0.5,
				cursor: "not-allowed",
			},
		};

		/** Fetch the host status snapshot. */
		async function fetchStatus() {
			const response = await fetch(`${API}/status`);
			if (!response.ok) throw new Error(`status: HTTP ${response.status}`);
			const envelope = await response.json();
			if (!envelope.ok) throw new Error(`status failed: ${envelope.error?.message ?? "unknown"}`);
			return envelope.value;
		}

		/** POST a mode switch. */
		async function callSwitch(mode) {
			const response = await fetch(`${API}/switch`, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ mode }),
			});
			if (!response.ok) throw new Error(`switch: HTTP ${response.status}`);
			const envelope = await response.json();
			if (!envelope.ok) throw new Error(`switch failed: ${envelope.error?.message ?? "unknown"}`);
			return envelope.value;
		}

		/**
		 * Network-mode settings section: a single toggle switch for LAN access,
		 * styled with the official --dsw-* tokens like the built-in sections.
		 */
		function NetworkModeSection() {
			const [status, setStatus] = react.useState(null);
			const [error, setError] = react.useState(null);
			const [message, setMessage] = react.useState(null);
			const [busy, setBusy] = react.useState(false);

			react.useEffect(() => {
				fetchStatus().then(setStatus).catch((err) => setError(err.message));
			}, []);

			const doSwitch = async (mode) => {
				setBusy(true);
				setError(null);
				setMessage(null);
				try {
					// switch 响应已含完整状态快照（mode/host/lanAddresses/trust 信息），
					// 直接采用即可；不要再发一次 status 请求（切换/重启期间连接可能断开导致误报 Failed to fetch）。
					const value = await callSwitch(mode);
					setMessage({ type: "info", text: value.message });
					setStatus((prev) => ({ ...(prev ?? {}), ...value }));
				} catch (err) {
					setError(err.message);
				} finally {
					setBusy(false);
				}
			};

			const mode = status?.mode ?? "localhost";
			const isLan = mode === "lan";
			const lanAddrs = status?.lanAddresses ?? [];

			return react_jsx_runtime.jsxs("div", {
				style: styles.section,
				children: [
					react_jsx_runtime.jsx("h2", { style: styles.title, children: "网络模式" }),
					react_jsx_runtime.jsx("p", {
						style: styles.description,
						children: "控制 DSH 服务监听的网络地址：本机模式仅本机可访问；开启局域网模式后，同一网段下的其他设备（手机、平板等）可通过下方地址访问。",
					}),

					/* ── 换网提示：当前 IP 不在 DSH 信任名单 → /api 会被 403 ── */
					status?.trustMismatch && react_jsx_runtime.jsx("div", {
						style: { ...styles.message, ...styles.messageError },
						children: `检测到当前网络 IP（${status.untrusted.join("、")}）未被 DSH 信任：从这些地址访问时，添加工作区等 /api 操作会被 403 拒绝。请重启 DSH 服务使新 IP 生效。`,
					}),

					/* ── 开关卡片 ── */
					react_jsx_runtime.jsx("div", {
						style: styles.card,
						children: [
							react_jsx_runtime.jsxs("div", {
								style: styles.row,
								children: [
									react_jsx_runtime.jsxs("div", {
										style: styles.rowMain,
										children: [
											react_jsx_runtime.jsx("div", { style: styles.rowTitle, children: "局域网访问" }),
											react_jsx_runtime.jsx("div", {
												style: styles.rowDesc,
												children: isLan ? "已开启：监听 0.0.0.0，局域网设备可访问" : "已关闭：仅监听 127.0.0.1",
											}),
										],
									}),
									react_jsx_runtime.jsx("button", {
										role: "switch",
										"aria-checked": isLan,
										disabled: busy,
										onClick: () => doSwitch(isLan ? "localhost" : "lan"),
										style: {
											...styles.toggle,
											...(busy ? styles.toggleDisabled : {}),
											background: isLan
												? "var(--dsw-alias-brand-primary)"
												: "var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base))",
											borderColor: isLan
												? "var(--dsw-alias-brand-primary)"
												: "var(--dsw-alias-border-l2)",
										},
										children: react_jsx_runtime.jsx("span", {
											style: {
												...styles.toggleKnob,
												transform: isLan ? "translateX(20px)" : "translateX(0)",
											},
										}),
									}),
								],
							}),
							react_jsx_runtime.jsxs("div", {
								style: styles.stateLine,
								children: [
									react_jsx_runtime.jsx("span", {
										style: {
											...styles.stateDot,
											background: isLan
												? "var(--dsw-alias-state-success-primary)"
												: "var(--dsw-alias-label-secondary)",
										},
									}),
									react_jsx_runtime.jsx("span", {
										children: isLan ? "局域网模式 · 绑定 0.0.0.0" : "本机模式 · 绑定 127.0.0.1",
									}),
								],
							}),
							react_jsx_runtime.jsx("div", {
								style: styles.rowDesc,
								children: "切换后需重启 DSH 生效。",
							}),
						],
					}),

					/* ── 局域网设备访问地址（局域网模式） ── */
					isLan && react_jsx_runtime.jsx("div", {
						style: styles.card,
						children: [
							react_jsx_runtime.jsx("div", { style: styles.rowTitle, children: "局域网设备访问地址（同一网段）" }),
							...lanAddrs.map((addr) => react_jsx_runtime.jsxs("div", {
								style: styles.rowMain,
								children: [
									react_jsx_runtime.jsx("div", {
										style: styles.monoLine,
										children: `http://${addr.address}:3080`,
									}),
									react_jsx_runtime.jsx("div", {
										style: styles.monoHint,
										children: addr.name,
									}),
								],
							}, `${addr.name}:${addr.address}`)),
							lanAddrs.length === 0 && react_jsx_runtime.jsx("div", {
								style: styles.rowDesc,
								children: "未检测到局域网地址，请检查网络连接。",
							}),
						],
					}),

					message && react_jsx_runtime.jsx("div", {
						style: { ...styles.message, ...(message.type === "info" ? styles.messageInfo : styles.messageError) },
						children: message.text,
					}),
					error && react_jsx_runtime.jsx("div", {
						style: { ...styles.message, ...styles.messageError },
						children: "操作失败：" + error,
					}),
				],
			});
		}

		/** zh / en dictionaries for the section. */
		const zh = { nav: "网络模式" };
		const en = { nav: "Network Mode" };

		/** Client plugin entry: register the settings section. */
		function apply(ctx) {
			ctx.effect(() => ctx.locale.register(NS, { zh, en }), "dsh-network-mode: dictionaries");
			const t = ctx.locale.bind(NS);
			ctx.slots.inject("settings.section", () => ctx.slots.register({
				name: "settings.section",
				id: "network-mode",
				order: 50,
				label: () => t("nav"),
				locale: NS,
				inject: () => ({ t }),
			}, () => react_jsx_runtime.jsx(NetworkModeSection, {})));
		}

		exports.NS = NS;
		exports.apply = apply;
		exports.inject = inject;
		exports.name = name;
		return module.exports;
	}
});
