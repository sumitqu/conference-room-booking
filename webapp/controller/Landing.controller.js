sap.ui.define([
    "sap/ui/core/mvc/Controller"
], function (Controller) {
    "use strict";

    return Controller.extend("sumit.controller.Landing", {

        onInit: function () {

            const oModel = this.getOwnerComponent().getModel();
            const sRole = oModel.getProperty("/currentView");

            const oRouter = this.getOwnerComponent().getRouter();

            if (sRole === "HOD") {
                oRouter.navTo("hod", {}, true);
            } else if (sRole === "ADMIN") {
                oRouter.navTo("admin", {}, true);
            } else {
                oRouter.navTo("dashboard", {}, true);
            }
        }

    });
});