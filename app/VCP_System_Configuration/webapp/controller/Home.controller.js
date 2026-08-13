sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageToast"
],
    /**
     * @param {typeof sap.ui.core.mvc.Controller} Controller
     */
    function (Controller, JSONModel, toast, Filter, FilterOperator, MessageToast) {
        "use strict";
        var that;
        return Controller.extend("vcpapp.vcpuserpreferences.controller.Home", {
            onInit: function () {
                that = this;
                that.bUserAccess = false;
                // that.getUser();
                that.getUserPreferences();
            },

            onAfterRendering: function () {
                this.viewDetails = new JSONModel();
                that.viewDetails.setSizeLimit(5000);
                this.variantModel = new JSONModel();
                that.variantModel.setSizeLimit(5000);
                that.deletedArray = [];
                that.oGModel = that.getOwnerComponent().getModel("oGModel");
                that.oConfig = that.byId("idParameterSYSCON");
                
                if (!this._manageVariant) {
                    this._manageVariant = sap.ui.xmlfragment(
                        "vcpapp.vcpuserpreferences.view.VariantNames",
                        this
                    );
                    this.getView().addDependent(this._manageVariant);
                }
                if (!this._nameFragment) {
                    this._nameFragment = sap.ui.xmlfragment(
                        "vcpapp.vcpuserpreferences.view.NameVariant",
                        this
                    );
                    this.getView().addDependent(this._nameFragment);
                }
                if (!this._popOver) {
                    this._popOver = sap.ui.xmlfragment(
                        "vcpapp.vcpuserpreferences.view.PopOver",
                        this
                    );
                    this.getView().addDependent(this._popOver);
                }
                if (!this.oCreatePrefFragment) {
                    this.oCreatePrefFragment = sap.ui.xmlfragment(
                        "vcpapp.vcpuserpreferences.view.createPreference",
                        this
                    );
                    this.getView().addDependent(this.oCreatePrefFragment);
                }
                if (!this.oParaDialogFragment) {
                    this.oParaDialogFragment = sap.ui.xmlfragment(
                        "vcpapp.vcpuserpreferences.view.preferenceHelpDialog",
                        this
                    );
                    this.getView().addDependent(this.oParaDialogFragment);
                }
                this.oConfigList = sap.ui.getCore().byId("PrefSlctListSYSCON");
                that.aTimeZones = [];
                that.getTimeZones();
                // that.getVariantData();
            },
            //#region GET 
            getUserPreferences: function () {
                that.aPreferences = []; that.aPreDefinedData = [];
                sap.ui.core.BusyIndicator.show();
                var oModel = that.getOwnerComponent().getModel("BModel");
                oModel.read("/getUserPreferences", {
                    success: function (oData) {
                        if(oData.results){
                            oData.results = oData.results.filter(f=>f.TYPE !='X');
                        }
                        that.aPreferences = oData.results;
                        that.aPreDefinedData = oData.results;
                        var oModel = new sap.ui.model.json.JSONModel();
                        oModel.setData({
                            results: that.aPreferences
                        })
                        that.getView().byId("idPreferencesSYSCON").setModel(oModel);
                        sap.ui.core.BusyIndicator.hide();
                    },
                    error: function () {
                        sap.ui.core.BusyIndicator.hide();
                        toast.show("error");
                    },
                });
                //Scroll to Top code
                let oDomRef = that.getView().byId("headPrefSearchSYSCON").getDomRef()
                if (oDomRef) {
                    var id = oDomRef.id;
                    document.getElementById(id).scrollIntoView();
                }
            },
            getTimeZones: function () {
                var oModel = that.getOwnerComponent().getModel("BModel");
                oModel.callFunction("/getTimeZones", {
                    success: function (oData) {
                        that.aTimeZones = JSON.parse(oData.getTimeZones);
                        sap.ui.core.BusyIndicator.hide();
                    },
                    error: function () {
                        sap.ui.core.BusyIndicator.hide();
                    },
                });
            },

            //user authentication  
            getUserDetails: function () {
                let vUser;
                if (sap.ushell.Container) {
                    let email = sap.ushell.Container.getService("UserInfo").getUser().getEmail();
                    vUser = (email) ? email : "";
                }
                return vUser;
            },
            getUser: function () {
                var oModel = this.getOwnerComponent().getModel("GModel");
                var vUser = this.getUserDetails();
                var oEntry = {
                    USERDATA: []
                };
                var oParamVals = {
                    USEREMAIL: vUser
                };
                oEntry.USERDATA.push(oParamVals);
                sap.ui.core.BusyIndicator.show();
                var oModel = that.getOwnerComponent().getModel("BModel");
                //Get service 
                oModel.callFunction("/genUserAppVisibility", {
                    method: "GET",
                    urlParameters: {
                        FLAG: 'G',
                        USERDATA: JSON.stringify(oEntry.USERDATA)
                    },
                    success: function (oData) {
                        if (oData?.results.length > 0) {
                            if (oData.results[0].UPDATE_CHK == "enabled") {
                                that.bUserAccess = true;
                            }
                        }
                        sap.ui.core.BusyIndicator.hide();
                        that.getUserPreferences();
                    },
                    error: function () {
                        sap.ui.core.BusyIndicator.hide();
                        that.getUserPreferences();
                    }
                });
            },
            //function for enable/disable edit and sync template buttons
            checkEnable: function () {
                return that.bUserAccess;
            },
            //#endregion

            //#region Events
            //Below function is called on search of preferences in filter bar
            onSearchPreferences: function () {
                var sQuery = that.byId("headPrefSearchSYSCON").getValue();
                // Check if search filter is to be applied
                sQuery = sQuery ? sQuery.trim() : "";
                var oFilters = [];
                if (sQuery !== "") {
                    oFilters.push(
                        new Filter({
                            filters: [
                                new Filter("PARAMETER", FilterOperator.Contains, sQuery),
                                new Filter("DESCRIPTION", FilterOperator.Contains, sQuery),
                            ],
                            and: false,
                        })
                    );
                }
                this.getView().byId("idPreferencesSYSCON").getBinding("items").filter(oFilters);
            },
            //Reset button click function
            onReset: function () {
                that.getView().byId("headPrefSearchSYSCON").setValue('');
                that.getView().byId("idParameterSYSCON").setValue('');
                if (that.aPreferences.length > 0) {
                    var oModel = new sap.ui.model.json.JSONModel();
                    oModel.setData({
                        results: that.aPreferences
                    })
                    that.getView().byId("idPreferencesSYSCON").setModel(oModel);
                }
            },
            getData: function () {
                that.getView().byId("headPrefSearchSYSCON").setValue('');
                let sParameterID = that.getView().byId('idParameterSYSCON').getValue();
                sap.ui.core.BusyIndicator.show();
                var oModel = that.getOwnerComponent().getModel("BModel");
                if (sParameterID != '') {
                    oModel.read("/getUserPreferences", {
                        filters: [
                            new Filter(
                                "PARAMETER",
                                FilterOperator.EQ,
                                sParameterID
                            )
                        ],
                        success: function (oData) {
                            var oModel = new sap.ui.model.json.JSONModel();
                            oModel.setData({
                                results: oData.results
                            })
                            that.getView().byId("idPreferencesSYSCON").setModel(oModel);
                            sap.ui.core.BusyIndicator.hide();
                        },
                        error: function () {
                            sap.ui.core.BusyIndicator.hide();
                            toast.show("error");
                        },
                    });
                } else {
                    that.getUserPreferences();
                }

            },
            onClosePref: function () {
                that.oCreatePrefFragment.close();
            },
            editPreference: function (oEvent) {
                that.resetFragment();
                let oRec = oEvent.getSource().getBindingContext().getObject();
                sap.ui.getCore().byId("prefTitleSYSCON").setTitle("Edit Configuration");
                sap.ui.getCore().byId("prefIdSYSCON").setValue(oRec.DESCRIPTION);
                sap.ui.getCore().byId("prefDescSYSCON").setValue(oRec.PARAMETER);
                sap.ui.getCore().byId("prefIdSYSCON").setEnabled(false);
                sap.ui.getCore().byId("prefDescSYSCON").setEnabled(false);
                that.selectionType = oRec.TYPE;
                that.oCreatePrefFragment.open();
                if (oRec.TYPE == 'C') {
                    sap.ui.getCore().byId("prefValueSYSCON").setVisible(false);
                    sap.ui.getCore().byId("prefTimeZoneSYSCON").setVisible(false);
                    sap.ui.getCore().byId("prefRecordsSYSCON").setVisible(false);
                    sap.ui.getCore().byId("prefSwitchSYSCON").setVisible(true);
                    sap.ui.getCore().byId("prefSwitchSYSCON").setState((oRec.PARAMETER_VALUE == 'Yes') ? true : false);
                }
                else if (oRec.TYPE == 'S') {
                    sap.ui.getCore().byId("prefValueSYSCON").setVisible(false);
                    sap.ui.getCore().byId("prefRecordsSYSCON").setVisible(false);
                    sap.ui.getCore().byId("prefSwitchSYSCON").setVisible(false);
                    sap.ui.getCore().byId("prefTimeZoneSYSCON").setVisible(true);
                    let oModel = new sap.ui.model.json.JSONModel();;
                    oModel.setSizeLimit(1000);
                    oModel.setData({
                        data: that.aTimeZones
                    })
                    sap.ui.getCore().byId("prefTimeZoneSYSCON").setModel(oModel);
                    let oSelection = that.aTimeZones.find(f => f.toString().startsWith(oRec.PARAMETER_VALUE));
                    if (oSelection) {
                        sap.ui.getCore().byId("prefTimeZoneSYSCON").setSelectedKey(oSelection);
                    }
                    sap.ui.getCore().byId("prefTimeZoneSYSCON").setFilterFunction(function (sTerm, oItem) {
                        if (sTerm != '') {
                            var escapedSTerm = sTerm.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                            return oItem.getText().match(new RegExp(escapedSTerm, "i")) || oItem.getKey().match(new RegExp(escapedSTerm, "i"));
                        }
                    });

                }
                else {
                    sap.ui.getCore().byId("prefSwitchSYSCON").setVisible(false);
                    sap.ui.getCore().byId("prefTimeZoneSYSCON").setVisible(false);
                    if (oRec.PARAMETER == 'MAX_RECORDS') {
                        sap.ui.getCore().byId("prefRecordsSYSCON").setVisible(true);
                        sap.ui.getCore().byId("prefValueSYSCON").setVisible(false);
                        setTimeout(() => {
                            sap.ui.getCore().byId("prefRecordsSYSCON").focus();
                            sap.ui.getCore().byId("prefRecordsSYSCON").setValue(oRec.PARAMETER_VALUE);
                        }, 300);
                    }
                    else {
                        sap.ui.getCore().byId("prefValueSYSCON").setVisible(true);
                        sap.ui.getCore().byId("prefRecordsSYSCON").setVisible(false);
                        setTimeout(() => {
                            sap.ui.getCore().byId("prefValueSYSCON").focus();
                            sap.ui.getCore().byId("prefValueSYSCON").setValue(oRec.PARAMETER_VALUE);
                        }, 300);
                    }
                }

            },
            onSavePreference: function () {
                let sParameter = sap.ui.getCore().byId("prefIdSYSCON").getValue(),
                    sDesc = sap.ui.getCore().byId("prefDescSYSCON").getValue();
                // sValue = sap.ui.getCore().byId("prefValueSYSCON").getValue();
                var sValue = '';
                if (that.selectionType == "I") {
                    if (sap.ui.getCore().byId("prefDescSYSCON").getValue() == 'MAX_RECORDS') {
                        sValue = sap.ui.getCore().byId("prefRecordsSYSCON").getValue();
                    }
                    else {
                        sValue = sap.ui.getCore().byId("prefValueSYSCON").getValue();
                    }

                }
                else if (that.selectionType == 'S') {
                    sValue = sap.ui.getCore().byId("prefTimeZoneSYSCON").getValue();
                    //only save utc time
                    if (sValue) {
                        sValue = sValue.split(") -")[0] + ")"
                    }
                }
                else {
                    sValue = (sap.ui.getCore().byId("prefSwitchSYSCON").getState()) ? "Yes" : "No";
                }
                if (!sValue) {
                    return toast.show('Please Enter Configuration Value');
                }
                if (sDesc == "PARALLEL_JOBS" || sDesc == "MAX_SNAPSHOT") {
                    if (isNaN(sValue) == true) {
                        return toast.show('Please Enter Only numbers for Value!');
                    }
                    else if (parseInt(sValue) <= 0 && sDesc == "PARALLEL_JOBS") {
                        return toast.show(`Number of ${sDesc} cannot be less than 1 `)
                    }
                    else if (parseInt(sValue) < 0 && sDesc == "MAX_SNAPSHOT") {
                        return toast.show(`Number of ${sDesc} cannot be less than Zero`)
                    }
                    else if (parseInt(sValue) > 104 && sDesc == "MAX_SNAPSHOT") {
                        return toast.show(`Maximum allowed Snapshots are for 104 Weeks!`)
                    }
                    sValue = parseInt(sValue);
                }
                else if (sDesc == "LAGS" && (parseInt(sValue) > 6 || parseInt(sValue)<1)) {
                        return toast.show(`The number of lags must be between 1 and 6.`)
                    }
                var User = "";
                if (sap.ushell.Container) {
                    let email = sap.ushell.Container.getService("UserInfo").getUser().getEmail();
                    User = (email) ? email : "";
                }
                var oModel = that.getOwnerComponent().getModel("BModel");
                var Flag = 'C';
                if (sap.ui.getCore().byId("prefTitleSYSCON").getTitle() != 'Create Configuration') {
                    Flag = 'U';
                }
                const obj = {
                    PARAMETER: sDesc,
                    DESCRIPTION: sParameter,
                    PARAMETER_VALUE: sValue,
                    CREATED_BY: User
                }
                oModel.callFunction("/maintainUserPreferences", {
                    method: "GET",
                    urlParameters: {
                        FLAG: Flag,
                        PREFERENCEDATA: JSON.stringify(obj)
                    },
                    success: function (oData) {
                        sap.m.MessageToast.show(oData.maintainUserPreferences.msg);
                        if (oData.maintainUserPreferences.error == false) {
                            that.onClosePref();
                            that.getUserPreferences();
                        }
                        sap.ui.core.BusyIndicator.hide();
                    },
                    error: function (oError) {
                        toast.show("Failed to Update Configuration");
                        sap.ui.core.BusyIndicator.hide();
                    },
                });
            },
            resetFragment: function () {
                sap.ui.getCore().byId("prefIdSYSCON").setValue('');
                sap.ui.getCore().byId("prefIdSYSCON").setEnabled(true);
                sap.ui.getCore().byId("prefDescSYSCON").setValue('');
                sap.ui.getCore().byId("prefValueSYSCON").setValue('');
            },
            prefValueHelp: function () {
                that.oParaDialogFragment.open();
                var oModel = new sap.ui.model.json.JSONModel();
                oModel.setData({
                    items: that.aPreferences
                })
                sap.ui.getCore().byId("PrefSlctListSYSCON").setModel(oModel);
                if(that.oConfig.getValue()){
                    that.oConfigList.getItems().forEach(item=>{
                        if(item.getTitle()===that.oConfig.getValue()){
                            item.setSelected(true);
                        }
                    })
                }
            },
            handleSearch: function (oEvent) {
                var sQuery =
                    oEvent.getParameter("value") || oEvent.getParameter("newValue"),
                    oFilters = [];
                // Check if search filter is to be applied
                sQuery = sQuery ? sQuery.trim() : "";
                if (sQuery !== "") {
                    oFilters.push(
                        new Filter({
                            filters: [
                                new Filter("PARAMETER", FilterOperator.Contains, sQuery),
                                new Filter("DESCRIPTION", FilterOperator.Contains, sQuery),
                            ],
                            and: false,
                        })
                    );
                }
                sap.ui.getCore().byId("PrefSlctListSYSCON").getBinding("items").filter(oFilters);
            },
            handleSelection: function (oEvent) {
                var aSelectedItems = oEvent.getParameter("selectedItems");
                that.byId("idParameterSYSCON").setValue(aSelectedItems[0].getTitle());
            },
            onNavPress: function () { //Help Icon click
                if (sap.ushell && sap.ushell.Container && sap.ushell.Container.getService) {
                    var oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation");
                    // generate the Hash to display 
                    var hash = (oCrossAppNavigator && oCrossAppNavigator.hrefForExternal({
                        target: {
                            semanticObject: "VCPDocument",
                            action: "Display"
                        }
                    })) || "";
                    //Generate a  URL for the second application
                    var url = window.location.href.split('#')[0] + hash;
                    //Navigate to second app
                    sap.m.URLHelper.redirect(url, true);
                }
            },
            runTemplates: function (oEvent) {//Action to sync Template Tables
                var aScheduleSEDT = that.getScheduleSEDT();
                var JobName = "SyncTemplates_" + new Date().getTime();
                var sData = {};
                var finalList = {
                    name: JobName,
                    description: JobName,
                    action: encodeURIComponent("/jobs/SyncTemplates"),
                    active: true,
                    httpMethod: "POST",
                    startTime: new Date(),
                    endTime: new Date(new Date().setDate(new Date().getDate() + 1)),
                    createdAt: aScheduleSEDT.djSdate,
                    schedules: [{
                        data: sData,
                        cron: '',
                        time: aScheduleSEDT.oneTime,
                        active: true,
                        startTime: new Date(),
                        endTime: new Date(new Date().setDate(new Date().getDate() + 1)),
                    }]
                };
                sap.ui.core.BusyIndicator.show();
                that.getOwnerComponent().getModel("JModel").callFunction("/addJobCreation", {
                    method: "GET",
                    urlParameters: {
                        jobDetails: JSON.stringify(finalList)
                    },
                    success: function (oData) {
                        sap.m.MessageToast.show(oData.addJobCreation.jobId + ": Job Created");
                        sap.ui.core.BusyIndicator.hide();
                    },
                    error: function (_error) {
                        sap.ui.core.BusyIndicator.hide();
                        sap.m.MessageToast.show("Error While syncing data!");
                    },
                });
            },
            getScheduleSEDT: function () {
                var aScheduleSEDT = {};
                var dDate = new Date();
                // 07-09-2022-1                
                var idSchTime = dDate.setSeconds(dDate.getSeconds() + 5);
                // 07-09-2022-1
                var idSETime = dDate.setHours(dDate.getHours() + 4);
                idSchTime = new Date(idSchTime);
                idSETime = new Date(idSETime);
                //var onetime = idSchTime;
                var djSdate = new Date(),
                    djEdate = idSETime,
                    dsSDate = new Date(),
                    dsEDate = idSETime,
                    tjStime,
                    tjEtime,
                    tsStime,
                    tsEtime;

                djSdate = djSdate.toISOString().split("T");
                tjStime = djSdate[1].split(":");
                djEdate = djEdate.toISOString().split("T");
                tjEtime = djEdate[1].split(":");
                dsSDate = dsSDate.toISOString().split("T");
                tsStime = dsSDate[1].split(":");
                dsEDate = dsEDate.toISOString().split("T");
                tsEtime = dsEDate[1].split(":");

                var dDate = new Date().toLocaleString().split(" ");
                aScheduleSEDT.djSdate = djSdate[0] + " " + tjStime[0] + ":" + tjStime[1] + " " + "+0000";
                aScheduleSEDT.djEdate = djEdate[0] + " " + tjEtime[0] + ":" + tjEtime[1] + " " + "+0000";
                aScheduleSEDT.dsSDate = dsSDate[0] + " " + tsStime[0] + ":" + tsStime[1] + " " + "+0000";
                aScheduleSEDT.dsEDate = dsEDate[0] + " " + tsEtime[0] + ":" + tsEtime[1] + " " + "+0000";
                aScheduleSEDT.oneTime = idSchTime;

                return aScheduleSEDT;

            },
            onChangeRecords: function (oEvent) {
                var oInput = oEvent.getSource();
                var sValue = oInput.getValue();
                var iMaxValue = 50000;
                if (sValue && parseInt(sValue, 10) > iMaxValue) {
                    oInput.setValue(iMaxValue);  // Set the value to the maximum if it exceeds 50,000
                }
            },
            //#endregion
            //#Variant Code Start//
            getVariantData: function () {

                var ndData = [];
                var dData = [], uniqueName = [];
                that.uniqueName = [];
                var oModel = that.getOwnerComponent().getModel('GModel');
                sap.ui.core.BusyIndicator.show();
                var variantUser = this.getUserDetails();
                // var variantUser = "pradeepkumardaka@sbpcorp.in";
                that.oGModel.setProperty("/UserId", variantUser);

                this.getView().getModel("BModel").read("/getVariantHeader", {
                    filters: [
                        new Filter(
                            "USER",
                            FilterOperator.EQ,
                            variantUser
                        ),
                        new Filter(
                            "APPLICATION_NAME",
                            FilterOperator.EQ,
                            "System Configuration"
                        ),
                    ],
                    success: function (oData) {
                        if (oData.results.length === 0) {
                            that.oGModel.setProperty("/variantDetails", "");
                            that.oGModel.setProperty("/fromFunction", "X");
                            uniqueName.unshift({
                                "VARIANTNAME": "Standard",
                                "VARIANTID": "0",
                                "DEFAULT": "Y",
                            })
                            that.oGModel.setProperty("/viewNames", uniqueName);
                            that.oGModel.setProperty("/defaultDetails", "");
                            that.viewDetails.setData({
                                items1: uniqueName
                            });
                            that.varianNames = uniqueName;
                            sap.ui.getCore().byId("idMatListSYSCON").setModel(that.viewDetails);
                            sap.ui.getCore().byId("idMatListSYSCON").removeSelections(true);
                            if (sap.ui.getCore().byId("varNameListSYSCON")) {
                                sap.ui.getCore().byId("varNameListSYSCON").setModel(that.viewDetails);
                            }
                            var Default = "Standard";
                            if (that.oGModel.getProperty("/newVaraintFlag") === "X") {
                                var newVariant = that.oGModel.getProperty("/newVariant");
                                that.handleSelectPress(newVariant[0].VARIANTNAME);
                                that.oGModel.setProperty("/newVaraintFlag", "");
                            } else {
                                that.handleSelectPress(Default);
                            }
                            sap.ui.getCore().byId("idSaveSYSCON").setVisible(false);
                        }
                        else {
                            for (var i = 0; i < oData.results.length; i++) {
                                if (oData.results[i].DEFAULT === "Y") {
                                    dData.push(oData.results[i]);
                                }
                                ndData.push(oData.results[i]);
                            }

                            if (dData.length > 0) {
                                that.oGModel.setProperty("/defaultVariant", dData);
                            }
                            that.oGModel.setProperty("/VariantData", ndData);

                            that.getTotalVariantDetails();
                        }
                    },
                    error: function (oData, error) {
                        sap.ui.core.BusyIndicator.hide();
                        MessageToast.show("error while loading variant details");
                    },
                });
            },
            getTotalVariantDetails: function () {
                var aData = [], uniqueName = [], details = {}, defaultDetails = [], oFilters = [];
                var headerData = that.oGModel.getProperty("/VariantData");
                if (headerData.length > 0) {
                    for (var i = 0; i < headerData.length; i++) {
                        oFilters.push(new Filter("VARIANTID", FilterOperator.EQ, headerData[i].VARIANTID));
                    }
                }
                this.getOwnerComponent().getModel("BModel").read("/getVariant", {
                    filters: [oFilters],
                    success: function (oData) {
                        var variantNewData = oData.results;
                        aData = variantNewData.map(item1 => {
                            const item2 = headerData.find(item2 => item2.VARIANTID === item1.VARIANTID);
                            return item2 ? { ...item1, ...item2 } : { ...item1 };
                        });
                        that.oGModel.setProperty("/variantDetails", aData);
                        if (aData.length > 0) {
                            uniqueName = that.removeDuplicate(aData, "VARIANTNAME");
                            that.oGModel.setProperty("/saveBtn", "");
                            for (var k = 0; k < uniqueName.length; k++) {
                                if (uniqueName[k].DEFAULT === "Y") {
                                    var Default = uniqueName[k].VARIANTNAME;
                                    details = {
                                        "VARIANTNAME": uniqueName[k].VARIANTNAME,
                                        "VARIANTID": uniqueName[k].VARIANTID,
                                        "USER": uniqueName[k].USER,
                                        "DEFAULT": "N"
                                    };
                                    defaultDetails.push(details);
                                    details = {};
                                }
                            }
                        }

                        that.oGModel.setProperty("/fromFunction", "X");
                        if (Default) {
                            uniqueName.unshift({
                                "VARIANTNAME": "Standard",
                                "VARIANTID": "0",
                                "DEFAULT": "N"
                            })
                            that.oGModel.setProperty("/viewNames", uniqueName);
                            that.variantModel.setData({
                                items1: uniqueName
                            });
                            that.varianNames = uniqueName;
                            that.oGModel.setProperty("/defaultDetails", defaultDetails);
                            sap.ui.getCore().byId("idMatListSYSCON").setModel(that.variantModel);
                            sap.ui.getCore().byId("idMatListSYSCON").removeSelections(true);
                            if (sap.ui.getCore().byId("varNameListSYSCON")) {
                                sap.ui.getCore().byId("varNameListSYSCON").setModel(that.variantModel);
                            }
                            if (that.oGModel.getProperty("/newVaraintFlag") === "X") {
                                var newVariant = that.oGModel.getProperty("/newVariant");
                                that.handleSelectPress(newVariant[0].VARIANTNAME);
                                that.oGModel.setProperty("/newVaraintFlag", "");
                            } else {
                                that.handleSelectPress(Default);
                            }
                        } else {
                            uniqueName.unshift({
                                "VARIANTNAME": "Standard",
                                "VARIANTID": "0",
                                "DEFAULT": "Y"
                            })
                            that.oGModel.setProperty("/viewNames", uniqueName);
                            that.oGModel.setProperty("/defaultDetails", "");

                            that.viewDetails.setData({
                                items1: uniqueName
                            });
                            that.varianNames = uniqueName;
                            sap.ui.getCore().byId("idMatListSYSCON").setModel(that.viewDetails);
                            sap.ui.getCore().byId("idMatListSYSCON").removeSelections(true);
                            if (sap.ui.getCore().byId("varNameListSYSCON")) {
                                sap.ui.getCore().byId("varNameListSYSCON").setModel(that.viewDetails);
                            }
                            var Default = "Standard";
                            if (that.oGModel.getProperty("/newVaraintFlag") === "X") {
                                var newVariant = that.oGModel.getProperty("/newVariant");
                                that.handleSelectPress(newVariant[0].VARIANTNAME);
                                that.oGModel.setProperty("/newVaraintFlag", "");
                            } else {
                                that.handleSelectPress(Default);
                            }
                        }
                        sap.ui.getCore().byId("idSaveSYSCON").setVisible(false);

                    },
                    error: function (oData, error) {
                        sap.ui.core.BusyIndicator.hide()
                        MessageToast.show("error while loading variant details");
                    },
                });
            },
            removeDuplicate: function (array, key) {
                var check = new Set();
                return array.filter(obj => !check.has(obj[key]) && check.add(obj[key]));
            },
            /**
                     * On selection of VIEW in POPOVER fragment.
                     * @param {*} oEvent 
                     */
            handleSelectPress: function (oEvent) {
                var oConfig,
                    oTokens = {};
                that.finaloTokens = [];
                that.oGModel.setProperty("/selectedConfig", '');
                that.byId("idParameterSYSCON").setValue();
                var oTableItems = that.oGModel.getProperty("/variantDetails");
                if (that.oGModel.getProperty("/fromFunction") === "X") {
                    that.oGModel.setProperty("/fromFunction", "");
                    var selectedApp = oEvent;
                    var listItems = sap.ui.getCore().byId("idMatListSYSCON").getItems();
                    for (var i = 0; i < listItems.length; i++) {
                        if (listItems[i].getTitle() === oEvent) {
                            listItems[i].setSelected(true);
                        }
                    }
                    that.byId("idVariantNameSYSCON").setText(selectedApp);
                    that.oGModel.setProperty("/variantName", selectedApp);
                } else {
                    var selectedApp = oEvent.getSource().getSelectedItem().getTitle();
                    that.byId("idVariantNameSYSCON").setText(selectedApp);
                    that.oGModel.setProperty("/variantName", selectedApp);
                }
                if (selectedApp !== "Standard") {
                    for (var i = 0; i < oTableItems.length; i++) {
                        if (selectedApp === oTableItems[i].VARIANTNAME && oTableItems[i].APPLICATION_NAME === "System Configuration") {
                            if (oTableItems[i].FIELD.includes("Configuration")) {
                                oConfig = oTableItems[i].VALUE;
                                that.byId("idParameterSYSCON").setValue(oConfig);
                                oTokens = {
                                    FIELD: oTableItems[i].FIELD,
                                    VALUE: oTableItems[i].VALUE
                                }
                                that.finaloTokens.push(oTokens);
                                that.oGModel.setProperty("/selectedConfig", oConfig);
                            }
                        }
                    }
                   

                    that._popOver.close();
                    sap.ui.core.BusyIndicator.hide();
                    that.byId("idDropDownSYSCON").setPressed(false);
                } else {
                    //do nothing
                    that.byId("idDropDownSYSCON").setPressed(false);
                    that.byId("idParameterSYSCON").setValue();
                    sap.ui.getCore().byId("idSaveSYSCON").setVisible(false);
                    that._popOver.close();
                    that.onReset();
                    if (that.oConfigList.getItems().length > 0) {
                        that.oConfigList.getItems().forEach(item => {
                            item.setSelected(false);
                        })
                    }
                    sap.ui.core.BusyIndicator.hide();
                }
            },
            /**
                               * On Press of drop down button
                               * @param {*} oEvent 
                               */
            onDropDownPress: function (oEvent) {
                var count = 0;
                if (oEvent.getSource().getPressed()) {
                    this._popOver.openBy(oEvent.getSource());
                    var ConfigDetails = that.byId("idParameterSYSCON").getValue();
                    var ConfigDefault = that.oGModel.getProperty("/selectedConfig");
                    var selectedID = that.byId("idVariantNameSYSCON").getText();
                    if (selectedID !== "Standard" && that.oGModel.getProperty("/saveBtn") !== "X") {
                        if (ConfigDetails !== ConfigDefault) {
                            sap.ui.getCore().byId("idSaveSYSCON").setVisible(true);
                            sap.ui.getCore().byId("idSaveSYSCON").setType("Emphasized");
                        }
                        else {
                            sap.ui.getCore().byId("idSaveSYSCON").setVisible(false);
                        }
                    } else {
                        sap.ui.getCore().byId("idSaveSYSCON").setVisible(false);
                        sap.ui.getCore().byId("idSaveSYSCON").setType("Emphasized");
                    }
                }
                else {
                    this._popOver.close();
                }
            },
            /**
                           * Opening the NameVariant fragment on press of "SaveAs" in popover fragment
                           */
            onVariantSave: function () {
                that.byId("idDropDownSYSCON").setPressed(false);
                that._popOver.close();
                that._nameFragment.open();
                sap.ui.getCore().byId("idInputSYSCON").setValue();
                sap.ui.getCore().byId("idInputSYSCON").setValueState("None");
                sap.ui.getCore().byId("idSaveBtnSYSCON").setEnabled(true);
            },
            /**
                        * Closing the namevariant fragment
                        */
            onSaveClose: function () {
                that._nameFragment.close();
            },
            /**
                           * Creating a new VIEW on press of save in NameVariant fragment
                           * @param {*} oEvent 
                           */
            onCreate: function (oEvent) {
                that.byId("idDropDownSYSCON").setPressed(false);
                var array = [];
                var details = {};
                if (that.oConfig.getValue()) {
                    var sConfig = that.byId("idParameterSYSCON").getValue();
                }
                var Field1 = that.byId("idParameterSYSCON").getParent().getItems()[0].getText();
                var varName = sap.ui.getCore().byId("idInputSYSCON").getValue();
                var sDefault = sap.ui.getCore().byId("_IDGenCheckBox1SYSCON").getSelected();
                if (!sConfig) {
                    sap.ui.getCore().byId("_IDGenCheckBox1SYSCON").setSelected(false);
                    sap.ui.getCore().byId("idInputSYSCON").setValue();
                    that._nameFragment.close();
                    return MessageToast.show("No values for filters in Configuration");
                }
                if (varName) {
                    if (sDefault && that.oGModel.getProperty("/defaultDetails").length > 0) {
                        var defaultChecked = "Y";
                        this.getView().getModel("BModel").callFunction("/updateVariant", {
                            method: "GET",
                            urlParameters: {
                                VARDATA: JSON.stringify(that.oGModel.getProperty("/defaultDetails"))
                            },
                            success: function (oData) {
                                MessageToast.show(oData);
                            },
                            error: function (error) {
                                MessageToast.show("Failed to create variant");
                            },
                        });

                    } else if (sDefault && that.oGModel.getProperty("/defaultDetails").length === 0) {
                        var defaultChecked = "Y";
                    } else {
                        var defaultChecked = "N";
                    }
                    if (that.oConfig.getValue()) {
                        details = {
                            Field: Field1,
                            FieldCenter: (1).toString(),
                            Value: sConfig,
                            FAVOURITE: "N",
                            Default: defaultChecked
                        }
                        array.push(details);
                    }

                    for (var j = 0; j < array.length; j++) {
                        array[j].IDNAME = varName;
                        array[j].App_Name = "System Configuration"
                    }
                    this.getView().getModel("BModel").callFunction("/createVariant", {
                        method: "GET",
                        urlParameters: {
                            Flag: "X",
                            USER: that.oGModel.getProperty("/UserId"),
                            VARDATA: JSON.stringify(array)
                        },
                        success: function (oData) {
                            that.oGModel.setProperty("/newVariant", oData.results);
                            that.oGModel.setProperty("/newVaraintFlag", "X");
                            sap.ui.getCore().byId("_IDGenCheckBox1SYSCON").setSelected(false);
                            sap.ui.getCore().byId("idInputSYSCON").setValue();
                            that._nameFragment.close();
                            that.onAfterRendering();
                        },
                        error: function (error) {
                            MessageToast.show("Failed to create variant");
                        },
                    });
                } else {
                    MessageToast.show("Please fill View Name");
                }
            },
            /**
                     * Opening the VariantNames fragment on press of "Manage" in popover fragment
                     * @param {*} oEvent 
                     */
            onManageOpen: function (oEvent) {
                that._popOver.close();
                that.byId("idDropDownSYSCON").setPressed(false);
                if (that.oGModel.getProperty("/deletedFlag") === "X") {
                    if (!this._manageVariant) {
                        this._manageVariant = sap.ui.xmlfragment(
                            "vcpapp.vcpuserpreferences.view.VariantNames",
                            this
                        );
                        this.getView().addDependent(this._manageVariant);
                    }
                    that.newModel = new JSONModel();
                    that.emptyModel = new JSONModel([]);
                    that.newModel.setData({ items1: that.varianNames });
                    sap.ui.getCore().byId("varNameListSYSCON").setModel(that.newModel);
                    that._manageVariant.open();
                    that.oGModel.setProperty('/deletedFlag', "");
                    that.deletedArray = [];
                }
                else {
                    that._manageVariant.open();
                }
            },
            /**
                       * Closing the VariantNames fragment
                       */
            handleManageClose: function () {
                sap.ui.getCore().byId("_IDGenSearchField1SYSCON").setValue();
                if (this._manageVariant) {
                    that._manageVariant.destroy(true);
                    that._manageVariant = "";
                    that.oGModel.setProperty('/deletedFlag', "X");
                }
            },
            /**
                   * Deleting the selected view in VariantNames fragment
                   */
            onViewDelete: function (oEvent) {
                var details = {};
                var deletedItem = parseInt(oEvent.getSource().getParent().getCells()[3].getText());
                var deletedItemName = oEvent.getSource().getParent().getCells()[0].getText();
                details = {
                    ID: deletedItem,
                    NAME: deletedItemName
                }
                that.deletedArray.push(details);
                details = {};
                var selectedItem = oEvent.getSource().getParent();
                var source = sap.ui.getCore().byId("varNameListSYSCON");
                source.removeItem(selectedItem);
                that.oGModel.setProperty('/deletedFlag', "X");
            },
            /**
                      * Saving the public/private property on click of save in VariantNames fragment. 
                      */
            onManage: function () {
                var newSelection = {};
                var newDefault = [];
                var initalDetails = that.oGModel.getProperty("/defaultVariant");
                var oTable = sap.ui.getCore().byId("varNameListSYSCON").getItems();
                if (that.deletedArray.length > 0) {
                    that.deleteVariant();

                }

                for (var i = 0; i < oTable.length; i++) {
                    if (oTable[i].getCells()[1].getSelected()) {
                        newSelection.VARIANTID = (oTable[i].getCells()[3].getText());
                        newSelection.VARIANTNAME = oTable[i].getCells()[0].getText();
                        newSelection.DEFAULT = "Y";
                        newDefault.push(newSelection);
                        newSelection = {};
                        break;
                    }
                }
                if (newDefault.length === 0) {
                    newSelection.VARIANTID = (oTable[0].getCells()[3].getText());
                    newSelection.VARIANTNAME = oTable[0].getCells()[0].getText();
                    newSelection.DEFAULT = "Y";
                    newDefault.push(newSelection);
                    newSelection = {};
                }
                if (initalDetails) {
                    if (parseInt(newDefault[0].VARIANTID) === initalDetails[0].VARIANTID) {
                        that.handleManageClose();
                    } else if (newDefault[0].VARIANTNAME === "Standard") {
                        for (i in initalDetails) {
                            initalDetails[i].DEFAULT = "N"
                        }
                        this.getView().getModel("BModel").callFunction("/updateVariant", {
                            method: "GET",
                            urlParameters: {
                                VARDATA: JSON.stringify(initalDetails)
                            },
                            success: function (oData) {
                                that.handleManageClose();
                                that.onAfterRendering();
                            },
                            error: function (error) {
                                MessageToast.show("Failed to update variant");
                            },
                        });
                    } else {

                        this.getView().getModel("BModel").callFunction("/updateVariant", {
                            method: "GET",
                            urlParameters: {
                                VARDATA: JSON.stringify(newDefault)
                            },
                            success: function (oData) {
                                that.handleManageClose();
                                that.onAfterRendering();
                            },
                            error: function (error) {
                                MessageToast.show("Failed to update variant");
                            },
                        });
                        for (i in initalDetails) {
                            initalDetails[i].DEFAULT = "N"
                        }
                        this.getView().getModel("BModel").callFunction("/updateVariant", {
                            method: "GET",
                            urlParameters: {
                                VARDATA: JSON.stringify(initalDetails)
                            },
                            success: function (oData) {
                                that.handleManageClose();
                                that.onAfterRendering();
                            },
                            error: function (error) {
                                MessageToast.show("Failed to update variant");
                            },
                        });

                    }
                } else {
                    this.getView().getModel("BModel").callFunction("/updateVariant", {
                        method: "GET",
                        urlParameters: {
                            VARDATA: JSON.stringify(newDefault)
                        },
                        success: function (oData) {
                            that.handleManageClose();
                            that.onAfterRendering();
                        },
                        error: function (error) {
                            MessageToast.show("Failed to update variant");
                        },
                    });
                }
            },
            /**
                          * Save the current view if any changes in the existing properties.
                          */
            onSave: function () {
                var updatedDetails = {};
                var updatedArray = [];
                var selectedItem = sap.ui.getCore().byId("idMatListSYSCON");
                if (selectedItem.getSelectedItem() !== null) {
                    var Default = selectedItem.getSelectedItem().getBindingContext().getObject().DEFAULT;
                    var VariantId = selectedItem.getSelectedItem().getBindingContext().getObject().VARIANTID;
                    var VariantName = selectedItem.getSelectedItem().getBindingContext().getObject().VARIANTNAME;

                } else {
                    var defaulDetails1 = that.oGModel.getProperty("/defaultDetails");
                    var VariantId = defaulDetails1[0].VARIANTID;
                    var VariantName = defaulDetails1[0].VARIANTNAME;
                    var Default = "Y";
                }
                if (that.oConfig.getValue()) {
                    var sConfig = that.byId("idParameterSYSCON").getValue();
                }

                var Field1 = that.byId("idParameterSYSCON").getParent().getItems()[0].getText();
                if (!sConfig) {
                    that._popOver.close();
                    return MessageToast.show("No values for filters in Manufacturing Location");
                }
                if (VariantName) {
                    if (that.oConfig.getValue()) {
                        updatedDetails = {
                            Field: Field1,
                            FieldCenter: (1).toString(),
                            Value: sConfig,
                            FAVOURITE: "N",
                            Default: Default
                        }
                        updatedArray.push(updatedDetails);
                    }
                    for (var j = 0; j < updatedArray.length; j++) {
                        updatedArray[j].ID = VariantId;
                        updatedArray[j].IDNAME = VariantName;
                        updatedArray[j].App_Name = "System Configuration"
                    }


                    this.getView().getModel("BModel").callFunction("/createVariant", {
                        method: "GET",
                        urlParameters: {
                            Flag: "E",
                            USER: that.oGModel.getProperty("/UserId"),
                            VARDATA: JSON.stringify(updatedArray)
                        },
                        success: function (oData) {
                            that.oGModel.setProperty("/newVariant", oData.results);
                            that.oGModel.setProperty("/newVaraintFlag", "X");
                            that.onAfterRendering();
                            that._popOver.close();
                            that.byId("idDropDownSYSCON").setPressed(false);
                        },
                        error: function (error) {

                            MessageToast.show("Failed to update variant");
                        },
                    });
                } else {
                    MessageToast.show("Please fill View Name");
                }
            },
            /**
               * Checking if view name already exists
               * @param {*} oEvent 
               */
            checkName: function (oEvent) {
                var sQuery = oEvent.getParameter("value") || oEvent.getParameter("newValue");
                var uniqueNames = that.oGModel.getProperty("/viewNames");
                for (var i = 0; i < uniqueNames.length; i++) {
                    if (sQuery === uniqueNames[i].VARIANTNAME) {
                        sap.ui.getCore().byId("idInputSYSCON").setValueState("Error");
                        break;
                    } else {
                        sap.ui.getCore().byId("idInputSYSCON").setValueState("None");
                        sap.ui.getCore().byId("idSaveBtnSYSCON").setEnabled(true);
                    }
                }
                if (sap.ui.getCore().byId("idInputSYSCON").getValueState() === "Error") {
                    sap.ui.getCore().byId("idSaveBtnSYSCON").setEnabled(false);
                }
            },
            /**
            * 
            */

            deleteVariant: function () {
                that.getView().getModel("BModel").callFunction("/createVariant", {
                    method: "GET",
                    urlParameters: {
                        Flag: "D",
                        USER: that.oGModel.getProperty("/UserId"),
                        VARDATA: JSON.stringify(that.deletedArray)
                    },
                    success: function (oData) {
                        that.deletedArray = [];
                    },
                    error: function (error) {
                        sap.ui.core.BusyIndicator.hide();
                        MessageToast.show("Failed to delete variant");
                    },
                });
            }
        });
    });
