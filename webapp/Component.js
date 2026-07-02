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
            UIComponent.prototype.init.apply(this, arguments);
            
            this.setModel(models.createDeviceModel(), "device");

            const oModel = new sap.ui.model.json.JSONModel({
                bookings: [],
                booking: {},
                currentView: "",
                appReady: false
            });
            this.setModel(oModel);
            // Fetch real bookings from backend
            fetch("/booking-api/odata/v4/booking/Bookings")
                .then(res => res.json())
                .then(data => {
                    console.log("COMPONENT loaded bookings:", data.value);
                    oModel.setProperty("/bookings", data.value || []);
                })
                .catch(err => console.error("Failed to load bookings", err));

            // Fetch real user role from approuter
            fetch("/user-api/currentUser")
                .then(res => res.json())
                .then(oUser => {
                    const aScopes = typeof oUser.scopes === "string"
                        ? oUser.scopes.split(",").map(s => s.trim())
                        : (Array.isArray(oUser.scopes) ? oUser.scopes : []);
                    let sRole = "EMPLOYEE";
                    if (aScopes.some(s => s.includes(".Admin"))) {
                        sRole = "ADMIN";
                    } else if (aScopes.some(s => s.includes(".HOD"))) {
                        sRole = "HOD";
                    }
                    oModel.setProperty("/currentView", sRole);
                    oModel.setProperty("/appReady", true);
                    oModel.setProperty("/userName", oUser.name || "");
                    this.getRouter().initialize()
                    if (sRole === "HOD") {
                        this.getRouter().navTo("hod");
                    }
                    else if (sRole === "ADMIN") {
                        this.getRouter().navTo("admin");
                    }
                    console.log("Detected Role:", sRole);
                    console.log("Scopes:", aScopes);
                })
                .catch(err => {
                    console.error("Failed to fetch user info", err);
                                    
                    oModel.setProperty("/appReady", true);

                    // fallback for employees
                    this.getRouter().initialize();

                });
        
        }
    });
});