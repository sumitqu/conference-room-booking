sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/Fragment",    
    "sap/m/MessageBox",
    "sap/m/MessageToast"

], function (Controller, Fragment,MessageBox, MessageToast) {
    "use strict";

    return Controller.extend("sumit.controller.HODDashboard", {

        // ✅ INIT
        onInit: function () {

            const oModel = this.getOwnerComponent().getModel();

            this.getView().setModel(oModel);

            // ✅ Set role for HOD
            oModel.setProperty("/currentView", "HOD");
        },

        // ✅ ROW CLICK (next step usage)
        onOpenRequest: function (oEvent) {

            const oBooking = oEvent.getSource().getBindingContext().getObject();
            console.log("HOD clicked request:", oBooking);
        },

onApprovalActionChange: function () {

    const oAction = Fragment.byId("approvalDialog", "approvalAction");
    const oAdmin = Fragment.byId("approvalDialog", "adminSelect");

    if (!oAction || !oAdmin) {
        return;
    }

    const sKey = oAction.getSelectedKey();

    oAdmin.setEnabled(sKey === "APPROVE");
},
onApprovalSubmit: function () {
    console.log("Submit clicked");

    const oAction = Fragment.byId("approvalDialog", "approvalAction");
    const oAdmin = Fragment.byId("approvalDialog", "adminSelect");
    const oRemarks = Fragment.byId("approvalDialog", "approvalRemarks");

    const sAction = oAction.getSelectedKey();
    const sAdmin = oAdmin.getSelectedKey();
    const sRemarks = oRemarks.getValue();
    console.log("Action:", sAction);
    console.log("Admin:", sAdmin);
    console.log("Remarks:", sRemarks);
    if (!sAction) {
        sap.m.MessageBox.error("Please select an Action.");
        return;
    }

    if (sAction === "APPROVE" && !sAdmin) {
        MessageBox.error("Please select an Admin.");
        return;
    }

    if (!sRemarks) {
        MessageBox.error("Please enter Remarks.");
        return;
    }

    console.log("Action:", sAction);
    console.log("Admin:", sAdmin);
    console.log("Remarks:", sRemarks);
    const oBooking = this._currentApprovalBooking;

    if (!oBooking) {
        MessageBox.error("No booking selected.");
        return;
    }

    if (sAction === "APPROVE") {

        oBooking.status = "HOD_APPROVED";
        oBooking.currentStage = "ADMIN";
        oBooking.assignedAdmin = sAdmin;
        if (!oBooking.decisionHistory) {
            oBooking.decisionHistory = [];
        }

        oBooking.decisionHistory.push({
            user: "Current HOD",
            role: "HOD",
            action: sAction === "APPROVE"
                ? "Approved and Forwarded"
                : "Rejected",
            remarks: sRemarks,
            date: new Date().toLocaleString()
        });

    } else {

        oBooking.status = "REJECTED";
        oBooking.currentStage = "COMPLETED";

    }

    const sBookingId = oBooking.ID;

    const oUpdatePayload = {
        status: sAction === "APPROVE"
            ? "HOD_APPROVED"
            : "REJECTED",

        currentStage: sAction === "APPROVE"
            ? "ADMIN"
            : "COMPLETED",

        assignedAdmin: sAction === "APPROVE"
            ? sAdmin
            : ""
    };

    fetch(`/booking-api/odata/v4/booking/Bookings(${sBookingId})`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(oUpdatePayload)
    })
    .then(() => {

        MessageToast.show("Workflow updated successfully");

        if (this._oApprovalDialog) {
            this._oApprovalDialog.close();
        }

    })
    .catch(err => {

        console.error(err);
        console.error("PATCH ERROR", err);

        MessageBox.error("Failed to update workflow.");

    });
    
},
onOpenApprovalForm: async function (oEvent) {

    const oBooking = oEvent.getSource()
        .getBindingContext()
        .getObject();

    this._currentApprovalBooking = oBooking;

    if (!this._oApprovalDialog) {

        this._oApprovalDialog = await sap.ui.core.Fragment.load({
            id: "approvalDialog",
            name: "sumit.view.BookingApproval",
            controller: this
        });

        this.getView().addDependent(this._oApprovalDialog);
    }

    const oModel = new sap.ui.model.json.JSONModel(oBooking);

    this._oApprovalDialog.setModel(oModel);

    this._oApprovalDialog.open();
    
},
onCloseApprovalDialog: function () {

    if (this._oApprovalDialog) {
        this._oApprovalDialog.close();
    }

},
        // ✅ COMMON CALENDAR UPDATE (CLEAN REUSE)
        _updateCalendar: function () {

            const oDashboard = this.getOwnerComponent()
                .getRouter()
                .getViews()
                ._oCache.dashboard?.controller;

            if (oDashboard && oDashboard._updateCalendarDates) {
                oDashboard._updateCalendarDates();
            }
        }

    });
});
