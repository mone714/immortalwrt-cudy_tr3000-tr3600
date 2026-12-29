include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-tr3600-switch
PKG_VERSION:=1.0.0
PKG_RELEASE:=1
PKG_LICENSE:=GPL-3.0-only
PKG_MAINTAINER:=Suxto <suxton@126.com>

include $(INCLUDE_DIR)/package.mk

define Package/luci-app-tr3600-switch
  SECTION:=luci
  CATEGORY:=LuCI
  SUBMENU:=3. Applications
  TITLE:=Configurable physical slide switch (BTN_0) for Cudy TR3600 / TR3000
  DEPENDS:=+luci-base +rpcd-mod-file
  PKGARCH:=all
endef

define Package/luci-app-tr3600-switch/description
  LuCI application to configure actions for the physical slide switch (BTN_0)
  on Cudy TR3600 / TR3000 and compatible OpenWrt travel routers.
  Supports Wi-Fi toggle, proxy service/mode switching (Nikki/OpenClash/HomeProxy/PassWall),
  VPN toggle (WireGuard/Tailscale), CPU governor switching, LED feedback, and custom shell commands.
endef

define Package/luci-app-tr3600-switch/conffiles
/etc/config/tr3600_switch
endef

define Build/Compile
endef

define Package/luci-app-tr3600-switch/install
	$(CP) ./files/* $(1)/
	chmod 0755 $(1)/usr/libexec/tr3600-switch-run
	chmod 0755 $(1)/etc/rc.button/BTN_0
	chmod 0755 $(1)/etc/init.d/tr3600-switch
endef

$(eval $(call BuildPackage,luci-app-tr3600-switch))
