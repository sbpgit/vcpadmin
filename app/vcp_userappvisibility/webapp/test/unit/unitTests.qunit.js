/* global QUnit */
QUnit.config.autostart = false;

sap.ui.getCore().attachInit(function () {
	"use strict";

	sap.ui.require([
		"vcpapp/vcp_user_appvisibility_role/test/unit/AllTests"
	], function () {
		QUnit.start();
	});
});
