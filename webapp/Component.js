sap.ui.define([
    "sap/ui/core/UIComponent",
    "sumit/model/models"
], (UIComponent, models) => {
    "use strict";

    return UIComponent.extend("sumit.Component", {
        metadata: {
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },
        init() {

            // ✅ call base init
            UIComponent.prototype.init.apply(this, arguments);

            // ✅ device model (keep)
            this.setModel(models.createDeviceModel(), "device");

            // ✅ ✅ ADD THIS: MAIN APP MODEL
            const oModel = new sap.ui.model.json.JSONModel({
                bookings: [],
                booking: {},
                currentView: "EMPLOYEE"
            });

            this.setModel(oModel);   // ✅ CRITICAL LINE

            // ✅ enable routing
            this.getRouter().initialize();
        }
    });
});