sap.ui.define([
    "sap/ui/core/mvc/Controller",
    'sap/m/MessageToast',
    "sap/m/MessageBox",
    "sap/ui/core/Fragment",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/export/library",
    "sap/ui/export/Spreadsheet",
    "sap/ui/core/util/Export",
    "sap/ui/core/util/ExportTypeCSV",
    "sap/ui/unified/library",
    "sap/ui/model/Sorter",
    "../model/formatter"
],
    /**
     * @param {typeof sap.ui.core.mvc.Controller} Controller
     */
    function (Controller, MessageToast, MessageBox, Fragment, Filter, FilterOperator, exportLibrary, Spreadsheet, Export, ExportTypeCSV, unifiedLibraryFragment, Sorter, formatter) {
        "use strict";
        var that;
        var aResults;
        var oButtonData = {
            reviewButton: false,
            backButtonVisible: false
        }

        return Controller.extend("vcpapp.vcpuserappvisibilityrole.controller.Home", {
            formatter: formatter,
            onInit: function () {

                that = this
                that.byId("idCopyUAV").setEnabled(false);
                that.byId("rolesTable").setVisible(false)
                this.onRead()
                if (sap.ushell) {
                    that.sUser = sap.ushell?.Container?.getService("UserInfo")?.getEmail()
                }
                if (!that.sUser) {
                    // that.sUser = 'shariefahamed@sbpcorp.in';
                }
                var oViewModel = new sap.ui.model.json.JSONModel({
                    multiMode: false
                });
                this.getView().setModel(oViewModel, "viewState");
                this.getView().getModel("viewState").setProperty("/multiMode", false);
            },
            //common
            formatLocations() {
                var aTokens = that.byId("idLocationInput").getTokens();
                let aData = []
                if (aTokens && aTokens.length > 0) {
                    aData = aTokens.map(el => el.getText())
                }
                if (!aData || aData.length === 0) {
                    return that.byId("reviewLoc").setText("Not Selected")
                }
                return that.byId("reviewLoc").setText(aData.join(", "))
            },

            formatMrpGroups(arr) {
                if (!arr || arr.length === 0) return "Not Selected"
                return arr.join(", ")
            },

            formatMatTypes(arr) {
                if (!arr || arr.length === 0) return "Not Selected"
                return arr.join(", ")
            },

            formatProducts() {
                var aTokens = that.byId("idProductInput").getTokens();
                let aData = []
                if (aTokens && aTokens.length > 0) {
                    aData = aTokens.map(el => el.getText())
                }
                if (!aData || aData.length === 0) {
                    return that.byId("reviewProd").setText("Not Selected")
                }
                return that.byId("reviewProd").setText(aData.join(", "))
                // if (!arr || arr.length === 0) return "Not Selected";
                // const items = arr.map(x => x.PRODUCT_ID);
                // return items.join(", ")
            },

            onRead: function () {
                this._loadAllRoles()
                this._loadLocMrpProducts()
                this._loadMaterialTypes()
            },

            // onAfterRendering
            onAfterRendering: function () {

                const oView = this.getView()
                const oWizardModel = new sap.ui.model.json.JSONModel({
                    roleName: "",
                    description: "",
                    active: true,
                    selectedLocations: [],
                    selectedMrpGroups: [],
                    selectedMaterialTypes: [],
                    selectedProducts: [],
                    rolePerms: {
                        READ: true,
                        CREATE: false,
                        UPDATE: false,
                        DELETE: false
                    }
                });
                // oWizardModel.setDefaultBindingMode(sap.ui.model.BindingMode.TwoWay);
                oWizardModel.setSizeLimit(100000);
                oView.setModel(oWizardModel, "wizardModel");

                var buttonModel = new sap.ui.model.json.JSONModel(oButtonData)
                oView.setModel(buttonModel, "buttonModel")
                var oTable = this.byId("otabUAV");
                var oModel = this.getOwnerComponent().getModel('oModel');
                that.oModel = this.getOwnerComponent().getModel('oModel');
                var sValue = that.byId("headSearchUAV").getValue()
                sap.ui.core.BusyIndicator.show();

                oModel.read('/getUserAppVisibility', {
                    success: function (aData) {
                        sap.ui.core.BusyIndicator.hide();
                        aResults = aData.results;
                        var oJSONModel = new sap.ui.model.json.JSONModel();
                        oJSONModel.setData({
                            aItems: aResults
                        });
                        oJSONModel.setSizeLimit(aResults.length);
                        oTable.setModel(oJSONModel);
                        // that.byId("rolesTable").setModel(oJSONModel)
                        that.byId("userTabFilter").setCount(aResults.length);
                        that.byId("idAddUAV").setEnabled(true);
                        that.byId("idCopyUAV").setEnabled(false);
                        if (sValue) {
                            that.onSearch(sValue)
                        }
                        else {
                            that.byId("headSearchUAV").setValue("");
                        }
                    },
                    error: function (error) {
                        sap.ui.core.BusyIndicator.hide();
                        sap.m.MessageBox.error("Failed to load User Roles. Please try again later.");
                        console.error("OData Error:", error);
                    }
                });
            },

            _loadAllRoles: function () {
                const oModel = this.getOwnerComponent().getModel('oModel');
                sap.ui.core.BusyIndicator.show();
                // that.byId("rolesTable").setBusy(true);
                oModel.read('/getRoles', {
                    success: (oData) => {
                        const oRolesModel = new sap.ui.model.json.JSONModel(oData.results);
                        this.getView().setModel(oRolesModel, "rolesModel");
                        that.byId("roleTabFilter").setCount(oData.results.length);
                        // that.byId("rolesTable").setBusy(false);
                        sap.ui.core.BusyIndicator.hide();
                    },
                    error: () => {
                        // that.byId("rolesTable").setBusy(false);
                        sap.ui.core.BusyIndicator.hide();
                    }
                })
            },

            _loadLocMrpProducts: function () {
                const oModel = this.getOwnerComponent().getModel('oModel');
                sap.ui.core.BusyIndicator.show();
                oModel.read('/getLocConfigProduct', {
                    success: (oData) => {
                        sap.ui.core.BusyIndicator.hide();
                        const oLocMrpProductsModel = new sap.ui.model.json.JSONModel(oData.results);
                        this.getView().setModel(oLocMrpProductsModel, "LocMrpProductsModel");

                        //settting unique mrpgroup to view
                        // const aUniqueMrp = [...new Set(oData.results.map(x => x.MRP_GROUP).
                        //     filter(x => x !== null && x !== undefined))].
                        //     map(x => ({ MRP_GROUP_ID: x }))
                        // const oUniqMrpGroupsModel = new sap.ui.model.json.JSONModel(aUniqueMrp)
                        // this.getView().setModel(oUniqMrpGroupsModel, "UniqMrpGroupsModel")
                    },
                    error: (err) => {
                        sap.ui.core.BusyIndicator.hide();
                        MessageToast.show("Error loading LocMrpPro data")
                        console.log("Error loading LocMrpPro data: ", err)
                    }
                })


                // this.getView().setModel(new sap.ui.model.json.JSONModel(arr), )
            },

            _loadMaterialTypes: function () {
                const oModel = this.getOwnerComponent().getModel('oModel');
                sap.ui.core.BusyIndicator.show();
                oModel.read('/getMaterialTypes', {
                    success: (oData) => {
                        sap.ui.core.BusyIndicator.hide();
                        const oMaterialTypesModel = new sap.ui.model.json.JSONModel(oData.results);
                        this.getView().setModel(oMaterialTypesModel, "MaterialTypesModel");

                        //settting unique materialtypes to view
                        // const aUniqueMaterialType = [...new Set(oData.results.map(x => x.PROD_TYPE))].
                        //     filter(x => x !== null && x !== undefined).
                        //     map(x => ({ MATERIAL_TYPE_ID: x }))
                        // const oUniqMaterialTypesModel = new sap.ui.model.json.JSONModel(aUniqueMaterialType)
                        // this.getView().setModel(oUniqMaterialTypesModel, "UniqMaterialTypesModel")

                    },
                    error: (err) => {
                        sap.ui.core.BusyIndicator.hide();
                        MessageToast.show("Error loading material types data")
                        console.log("Error loading material types data: ", err)
                    }
                })
            },



            allRolesSearch: function (oEvent) {
                const sQuery = oEvent.getParameter("newValue").trim()
                const ptable = this.byId("rolesTable")
                const pBindingItems = ptable.getBinding("rows")
                if (!pBindingItems) return;
                if (sQuery) {
                    const pFilter = [
                        new sap.ui.model.Filter({
                            filters: [
                                new sap.ui.model.Filter("ROLE_NAME", sap.ui.model.FilterOperator.Contains, sQuery),
                                new sap.ui.model.Filter("DESCRIPTION", sap.ui.model.FilterOperator.Contains, sQuery)
                            ],
                            and: false
                        })
                    ]

                    pBindingItems.filter(pFilter)
                }
                else {
                    pBindingItems.filter([])
                }
            },

            onRoleActiveToggle: function (oEvent) {
                sap.ui.core.BusyIndicator.show(0);
                const bState = oEvent.getSource().getState();
                const oCtx = oEvent.getSource().getBindingContext("rolesModel");
                const Role = oEvent.getSource().getParent().getCells()[0].getText();
                // update locally in model
                oCtx.getModel().setProperty(oCtx.getPath() + "/ACTIVE", bState);

                const oModel = this.getOwnerComponent().getModel("oModel");

                const oPayload = {
                    ...oCtx.getObject(),
                    ACTIVE: bState
                };


                oModel.update(`/getRoles('${oPayload.ROLE_NAME}')`, oPayload, {
                    success: () => {
                        sap.ui.core.BusyIndicator.hide()
                        bState == true ? MessageToast.show(`Role:${Role} Activated Successfully.`) : MessageToast.show(`Role:${Role} Deactivated Successfully`)

                    },
                    error: () => {
                        sap.ui.core.BusyIndicator.hide()
                        bState == true ? MessageToast.show(`Unable to activate the role:${Role}`) : MessageToast.show(`Unable to deactivate the role:${Role}`)
                    }
                });

            },

            onTabSelect: function (oEvent) {
                const sKey = oEvent.getParameter("key");
                this.byId("otabUAV").setVisible(sKey === "users");
                if (sKey === "roles") {
                    this.onCloseUserDetails()
                    that.byId("rolesTable").setSelectionMode("Single");
                    that.byId("idDeleteRole").setVisible(false);
                    that.byId("idDownloadRole").setVisible(false);
                    that.getView().getModel("viewState").setProperty("/multiMode", false);
                }
                this.byId("idSearchRAllRoles").setValue("")
                this._loadAllRoles()

                this.byId("rolesTable").setVisible(sKey === "roles");
            },

            // when click on user records

            _loadAssignedUserRoles: function (user) {
                const oModel = this.getOwnerComponent().getModel("oModel");
                const oView = this.getView();

                sap.ui.core.BusyIndicator.show();

                oModel.read("/getUserRoles", {
                    filters: [new sap.ui.model.Filter("USER", "EQ", user.USER)],
                    sorters: [
                        new sap.ui.model.Sorter("ROLE_NAME", false) // Ascending Order
                    ],
                    success: (oData) => {
                        sap.ui.core.BusyIndicator.hide();

                        const oUserRolesModel = new sap.ui.model.json.JSONModel({
                            USER: user.USER,
                            roles: oData.results
                        });

                        oView.setModel(oUserRolesModel, "userRolesModel");
                    },
                    error: () => {
                        sap.ui.core.BusyIndicator.hide();
                        MessageToast.show("Failed to load roles");
                    }
                });
            },

            onUserPress: function (oEvent) {
                const oContext = oEvent.getSource().getBindingContext();
                const selectedUser = oContext.getObject();

                this._sUseremail = selectedUser.USER

                this._loadAssignedUserRoles(selectedUser);
                this.byId("searchInnerRole").setValue("")
                const oFCL = this.byId("fcl");
                oFCL.setLayout(sap.f.LayoutType.TwoColumnsBeginExpanded);
            },

            onRoleRecordPress: function () {
                this.byId("idIconTabHeader").setSelectedKey("roles")
                this.byId("otabUAV").setVisible(false)
                this.byId("rolesTable").setVisible(true)
                this.onCloseUserDetails()
            },
            onCloseUserDetails: function () {
                const oFCL = this.byId("fcl");
                oFCL.setLayout(sap.f.LayoutType.OneColumn);
            },

            onInnerRoleSearch: function (oEvent) {
                const sQuery = oEvent.getParameter("newValue").trim()
                const ptable = this.byId("innerRolesTable")
                const pBindingItems = ptable.getBinding("items")

                if (sQuery) {
                    const pFilter = [
                        new sap.ui.model.Filter({
                            filters: [
                                new sap.ui.model.Filter("ROLE_NAME", sap.ui.model.FilterOperator.Contains, sQuery),
                                new sap.ui.model.Filter("DESCRIPTION", sap.ui.model.FilterOperator.Contains, sQuery)
                            ],
                            and: false
                        })

                    ]
                    pBindingItems.filter(pFilter)
                }
                else {
                    pBindingItems.filter([])
                }
            },

            onOpenAssignRole: function () {
                const oView = this.getView()
                const userRolesData = oView.getModel("userRolesModel").getData()
                const allRolesData = oView.getModel("rolesModel").getData()

                const assignedRoles = userRolesData.roles.map(r => r.ROLE_NAME);
                const availableRoles = allRolesData.filter(role =>
                    role.ACTIVE === true &&
                    !assignedRoles.includes(role.ROLE_NAME)
                );

                if (!this.assignRoleDialog) {
                    this.assignRoleDialog = sap.ui.xmlfragment(oView.getId(), "vcpapp.vcpuserappvisibilityrole.fragment.assignRole", this)
                    oView.addDependent(this.assignRoleDialog)
                }

                //set unassgined(available) roles
                oView.setModel(new sap.ui.model.json.JSONModel(availableRoles), "unassignedRolesModel")

                this.byId("searchAssignRole").setValue("")
                this.byId("assignRoleConfirmBtn").setEnabled(false)
                this.assignRoleDialog.open()

            },
            onAssignRoleSelectionChange: function (oEvent) {
                const oTable = oEvent.getSource();
                const aSelected = oTable.getSelectedItems();

                const oAssignBtn = this.byId("assignRoleConfirmBtn");

                if (aSelected.length > 0) {
                    oAssignBtn.setEnabled(true);
                } else {
                    oAssignBtn.setEnabled(false);
                }
            },
            //function to update whenever change in user setup
            updateUser: function (sUser) {
                const oPayload = {
                    UPDATED_TIME: new Date().toISOString()
                };
                that.oModel.update(
                    `/getUserAppVisibility('${sUser}')`,
                    oPayload,
                    {
                        merge: true,
                        success: () => that.onAfterRendering(),
                        error: (e) => console.error(e)
                    }
                );
            },

            onAssignRolesConfirm: function () {
                const userEmail = this._sUseremail
                const oTable = this.byId("availableRolesTable")
                const sRoles = oTable.getSelectedItems()
                    .map(i => i.getBindingContext("unassignedRolesModel").getObject())

                const oModel = this.getOwnerComponent().getModel('oModel');

                sRoles.forEach(role => {
                    oModel.create("/getAssignedUserRoles", {
                        USER: userEmail,
                        ROLE_NAME: role.ROLE_NAME,
                        DESCRIPTION: role.DESCRIPTION
                    }, {
                        success: () => {
                            this._loadAssignedUserRoles({ USER: this._sUseremail });
                            MessageToast.show("Roles Assigned")
                            that.updateUser(userEmail);
                        }
                    });
                });

                this.assignRoleDialog.close()
            },

            onSearchAssignRoles: function (oEvent) {
                const sQuery = oEvent.getParameter("newValue").trim()
                const ptable = this.byId("availableRolesTable")
                const pBindingItems = ptable.getBinding("items")

                if (sQuery) {
                    const pFilter = [
                        new sap.ui.model.Filter({
                            filters: [
                                new sap.ui.model.Filter("ROLE_NAME", sap.ui.model.FilterOperator.Contains, sQuery),
                                new sap.ui.model.Filter("DESCRIPTION", sap.ui.model.FilterOperator.Contains, sQuery)
                            ],
                            and: false
                        })

                    ]
                    pBindingItems.filter(pFilter)
                }
                else {
                    pBindingItems.filter([])
                }
            },

            onAssignRolesCancel: function () {
                this.assignRoleDialog.close()
            },

            onUnassignRole: function (oEvent) {
                const roleObj = oEvent.getSource().getBindingContext("userRolesModel").getObject()
                const roleName = roleObj.ROLE_NAME
                const userEmail = this._sUseremail
                const oDialog = new sap.m.Dialog({
                    title: "Unassign Role",
                    type: "Message",
                    content: new sap.m.VBox({
                        items: [
                            new sap.m.Text({
                                text: `Do you want to unassign Role: ${roleName}?`
                            })
                        ]
                    }).addStyleClass("sapUiSmallMarginTop"),

                    buttons: [
                        new sap.m.Button({
                            text: "Yes",
                            type: "Emphasized",
                            press: () => {
                                that._performUnassignRole(userEmail, roleName);
                                oDialog.close();
                            }
                        }),
                        new sap.m.Button({
                            text: "No",
                            type: "Transparent",
                            press: () => {
                                oDialog.close();
                            }
                        })
                    ],

                    afterClose: function () {
                        oDialog.destroy();
                    }
                });

                oDialog.open();

            },

            _performUnassignRole: function (userEmail, roleName) {
                const oModel = this.getOwnerComponent().getModel('oModel')
                const sPath = `/getAssignedUserRoles(USER='${userEmail}',ROLE_NAME='${roleName}')`;

                sap.ui.core.BusyIndicator.show();
                oModel.remove(sPath, {
                    success: () => {
                        sap.ui.core.BusyIndicator.hide();
                        MessageToast.show("Role Unassigned")
                        this._loadAssignedUserRoles({ USER: this._sUseremail });
                        that.updateUser(userEmail);
                    },
                    error: (err) => {
                        sap.ui.core.BusyIndicator.hide();
                        MessageToast.show("Error Unassigning Role")
                    }
                })
            },

            onMrpGroupDropdownOpen: function () {
                const oView = this.getView();
                const oWizardModel = oView.getModel("wizardModel");

                const aAllData = oView.getModel("LocMrpProductsModel").getData();

                const aSelLocs = oWizardModel.getProperty("/selectedLocations") || [];
                const aSelProds = oWizardModel.getProperty("/selectedProducts") || [];
                const aSelMat = oWizardModel.getProperty("/selectedMaterialTypes") || [];

                let aFiltered = aAllData;

                if (aSelLocs.length > 0) {
                    const l = aSelLocs.map(x => x.LOCATION_ID);
                    aFiltered = aFiltered.filter(i => l.includes(i.LOCATION_ID));
                }

                if (aSelProds.length > 0) {
                    const p = aSelProds.map(x => x.PRODUCT_ID);
                    aFiltered = aFiltered.filter(i => p.includes(i.PRODUCT_ID));
                }

                if (aSelMat.length > 0) {
                    const aMT = oView.getModel("MaterialTypesModel").getData();
                    let validMrpGroups = aMT.filter(mt => aSelMat.includes(mt.PROD_TYPE))
                        .map(mt => mt.MRP_GROUP);
                    aFiltered = aFiltered.filter(i => validMrpGroups.includes(i.MRP_GROUP));
                }

                const aUniqueMrpGroups = this._getUnique(aFiltered, "MRP_GROUP")

                oView.setModel(new sap.ui.model.json.JSONModel(aUniqueMrpGroups), "UniqMrpGroupsModel");

            },

            onMaterialTypeDropdownOpen: function () {
                const oView = this.getView();
                const oWizardModel = oView.getModel("wizardModel");

                // const aAllData = oView.getModel("LocMrpProductsModel").getData();
                const aMT = oView.getModel("MaterialTypesModel").getData();

                const aSelLocs = oWizardModel.getProperty("/selectedLocations") || [];
                const aSelProds = oWizardModel.getProperty("/selectedProducts") || [];
                const aSelMrp = oWizardModel.getProperty("/selectedMrpGroups") || [];

                let aFiltered = aMT
                if (aSelLocs.length > 0) {
                    const l = aSelLocs.map(x => x.LOCATION_ID);
                    aFiltered = aFiltered.filter(i => l.includes(i.LOCATION_ID));
                }
                if (aSelProds.length > 0) {
                    const p = aSelProds.map(x => x.PRODUCT_ID);
                    aFiltered = aFiltered.filter(i => p.includes(i.PRODUCT_ID));
                }
                if (aSelMrp.length > 0) {
                    const mrps = aSelMrp
                    aFiltered = aFiltered.filter(i => mrps.includes(i.MRP_GROUP))
                }

                const aUniqueMaterialTypes = this._getUnique(aFiltered, "PROD_TYPE")

                oView.setModel(new sap.ui.model.json.JSONModel(aUniqueMaterialTypes), "UniqMaterialTypesModel")

            },

            handleButtonsVisibility: function () {
                var oModel = this.getView().getModel("buttonModel");
                switch (this._iSelectedStepIndex) {
                    case 0:
                        oModel.setProperty("/nextButtonVisible", true);
                        oModel.setProperty("/nextButtonEnabled", true);
                        oModel.setProperty("/backButtonVisible", false);
                        oModel.setProperty("/reviewButtonVisible", false);
                        oModel.setProperty("/finishButtonVisible", false);
                        oModel.setProperty("/finishUpdateButtonVisible", false);
                        break;
                    case 1:
                        oModel.setProperty("/backButtonVisible", true);
                        oModel.setProperty("/nextButtonVisible", false);
                        oModel.setProperty("/reviewButtonVisible", true);
                        oModel.setProperty("/finishButtonVisible", false);
                        oModel.setProperty("/finishUpdateButtonVisible", false);
                        break;
                    case 2:
                        oModel.setProperty("/nextButtonVisible", false);
                        if (that.oMode == 'Create') {
                            oModel.setProperty("/finishButtonVisible", true);
                            oModel.setProperty("/finishUpdateButtonVisible", false);
                        }
                        else {
                            oModel.setProperty("/finishButtonVisible", false);
                            oModel.setProperty("/finishUpdateButtonVisible", true);
                        }
                        oModel.setProperty("/backButtonVisible", true);
                        oModel.setProperty("/reviewButtonVisible", false);
                        break;
                    default: break;
                }
            },
            handleNavigationChange: function (oEvent) {

                this._oSelectedStep = oEvent.getParameter("step");
                this._iSelectedStepIndex = this._oWizard.getSteps().indexOf(this._oSelectedStep);
                this.handleButtonsVisibility();
            },

            onDialogNextButton: function () {
                this._iSelectedStepIndex = this._oWizard.getSteps().indexOf(this._oSelectedStep);
                var oNextStep = this._oWizard.getSteps()[this._iSelectedStepIndex + 1];

                if (this._iSelectedStepIndex == 0) {

                }

                if (this._oSelectedStep && !this._oSelectedStep.bLast) {
                    this._oWizard.goToStep(oNextStep, true);
                } else {
                    this._oWizard.nextStep();
                }

                this._iSelectedStepIndex++;
                this._oSelectedStep = oNextStep;

                this.handleButtonsVisibility();
                that.formatLocations();
                that.formatProducts();
            },

            onRoleNameChange: function (oEvent) {
                var sValue = oEvent.getSource().getValue().trim();
                const oModel = this.getOwnerComponent().getModel('oModel');

                var aFilters = [
                    new sap.ui.model.Filter("ROLE_NAME", sap.ui.model.FilterOperator.EQ, sValue.toLowerCase()),
                    new sap.ui.model.Filter("ROLE_NAME", sap.ui.model.FilterOperator.EQ, sValue.toUpperCase())
                ];

                var oFinalFilter = new sap.ui.model.Filter({
                    filters: aFilters,
                    and: false
                });

                oModel.read("/getRoles", {

                    filters: [oFinalFilter],
                    success: function (oData) {

                        if (oData.results.length > 0) {
                            oEvent.getSource().setValueState("Error");
                            oEvent.getSource().focus();
                            oEvent.getSource().setValueStateText("Role name already exists");
                            const buttonModel = that.getView().getModel('buttonModel')
                            // this._oWizard.setCurrentStep(this.byId("step1"))
                            buttonModel.setProperty("/nextButtonEnabled", false);
                            buttonModel.setProperty("/finishButtonVisible", false);
                        } else {
                            oEvent.getSource().setValueState("None");
                        }
                    },
                    error: function () {
                        console.log("Error reading roles");
                    }
                })
            },

            additionalInfoValidation: function () {
                const rolenameInputID = this.byId("roleNameInput")

                const roleName = rolenameInputID.getValue().trim()

                this.handleButtonsVisibility();
                let isValid = true

                if (!roleName) {
                    rolenameInputID.setValueState("Error");
                    rolenameInputID.setValueStateText("Role Name is required");
                    isValid = false
                }
                else if (!/^[A-Za-z0-9_]+$/.test(roleName)) {
                    isValid = false;
                    rolenameInputID.setValueState("Error");
                    rolenameInputID.setValueStateText("Only letters, numbers and under score are allowed");
                }
                else {
                    rolenameInputID.setValueState("None");
                }

                if (!isValid) {
                    const buttonModel = this.getView().getModel('buttonModel')
                    this._oWizard.setCurrentStep(this.byId("step1"))
                    buttonModel.setProperty("/nextButtonEnabled", false);
                    buttonModel.setProperty("/finishButtonVisible", false);
                }

            },

            onDialogBackButton: function () {
                this._iSelectedStepIndex = this._oWizard.getSteps().indexOf(this._oSelectedStep);
                var oPreviousStep = this._oWizard.getSteps()[this._iSelectedStepIndex - 1];

                if (this._oSelectedStep) {
                    this._oWizard.goToStep(oPreviousStep, true);
                } else {
                    this._oWizard.previousStep();
                }

                this._iSelectedStepIndex--;
                this._oSelectedStep = oPreviousStep;

                this.handleButtonsVisibility();
            },

            onPermSelect: function (oEvent) {
                const oModel = this.getView().getModel("wizardModel");
                const key = oEvent.getSource().getText().toUpperCase();
                const selected = oEvent.getSource().getSelected();

                // Update property properly
                oModel.setProperty(`/rolePerms/${key}`, selected);

                const perms = oModel.getProperty("/rolePerms")
                // Read auto enable
                if (perms.CREATE || perms.UPDATE || perms.DELETE) {
                    oModel.setProperty("/rolePerms/READ", true);
                }
            },

            handleWizardCancel: function () {
                let sText = that.oMode === "Create" ? "creation" : "updation";
                MessageBox["warning"](`Are you sure you want to cancel role ${sText}?`, {
                    actions: [MessageBox.Action.YES, MessageBox.Action.NO],
                    onClose: function (oAction) {
                        if (oAction === MessageBox.Action.YES) {
                            this._oWizard.discardProgress(this._oWizard.getSteps()[0]);
                            this.byId("roleWizardDialog").close();
                            this.getView().getModel("buttonModel").setData(Object.assign({}, oButtonData));
                            this._resetWizard()
                        }
                    }.bind(this)
                });
            },



            onDeleteRole: function () {
                const oTable = this.byId("rolesTable");
                const roleTableSelItems = oTable
                    .getSelectedIndices()
                    .map(i => oTable.getContextByIndex(i).getObject());

                const oDialog = new sap.m.Dialog({
                    title: "Delete Role",
                    type: "Message",
                    content: new sap.m.VBox({
                        items: [
                            new sap.m.Text({
                                text: `Are you sure you want to delete the selected roles?`
                            })
                        ]
                    }).addStyleClass("sapUiSmallMarginTop"),

                    buttons: [
                        new sap.m.Button({
                            text: "Yes",
                            type: "Emphasized",
                            press: () => {
                                let aRoles = [];
                                roleTableSelItems.forEach(role => {
                                    aRoles.push(role.ROLE_NAME);
                                    const spath = `/getRoles('${role.ROLE_NAME}')`
                                    that.oModel.remove(spath, {
                                        success: () => {
                                            MessageToast.show("Deletion Successful")
                                            this._loadAllRoles()
                                            this.byId("idDeleteRole").setEnabled(false);
                                            this.byId("idDownloadRole").setEnabled(false);
                                            oDialog.close();
                                        },
                                        error: (err) => {
                                            MessageToast.show("Error Deleting Roles")
                                        }
                                    })

                                    //Unassign deleted roles
                                    that.deleteAssignedRoles(aRoles);
                                })

                            }
                        }),
                        new sap.m.Button({
                            text: "No",
                            type: "Transparent",
                            press: () => {
                                oDialog.close();
                            }
                        })
                    ],

                    afterClose: function () {
                        oDialog.destroy();
                    }
                });

                oDialog.open();
            },

            roleTableSelectionchg: function () {
                const roleTableSelItems = this.byId("rolesTable").getSelectedIndices();
                //Copy Button
                if (roleTableSelItems.length == 1) {
                    this.byId("idCopyRole").setEnabled(true)
                }
                else {
                    this.byId("idCopyRole").setEnabled(false)
                }
                //Delete Button 
                if (roleTableSelItems.length > 0) {
                    this.byId("idDeleteRole").setEnabled(true);
                    this.byId("idDownloadRole").setEnabled(true);
                }
                else {
                    this.byId("idDeleteRole").setEnabled(false);
                    this.byId("idDownloadRole").setEnabled(false);
                }
            },

            _resetWizard: function () {
                const oView = this.getView();
                oView.getModel("wizardModel").setData({
                    roleName: "",
                    description: "",
                    active: true,
                    selectedLocations: [],
                    selectedMrpGroups: [],
                    selectedMaterialTypes: [],
                    selectedProducts: [],
                    rolePerms: {
                        READ: true,
                        CREATE: false,
                        UPDATE: false,
                        DELETE: false
                    }

                });

                const matTypemcbID = this.byId("idMaterialTypeMCB");
                matTypemcbID.setSelectedKeys([]);

                const mrpGrpmcbID = this.byId("idMrpGroupMCB");
                mrpGrpmcbID.setSelectedKeys([]);

                oView.getModel("buttonModel").setData(Object.assign({}, oButtonData));
                this._oWizard.discardProgress(this._oWizard.getSteps()[0]);
                this.createRoleWizardDialog.close();
            },


            //LocationVHD

            handleTokenRemoval: function (oEvent, sPath, sKey) {
                const oView = this.getView();
                const oWizardModel = oView.getModel("wizardModel");

                if (oEvent.getParameter("type") === "removed") {
                    const aRemovedTokens = oEvent.getParameter("removedTokens").map(t => t.getText());
                    const aExisting = oWizardModel.getProperty(sPath) || [];
                    const aUpdated = aExisting.filter(item => !aRemovedTokens.includes(item[sKey]));
                    oWizardModel.setProperty(sPath, aUpdated);
                }
            },

            onLocationValueHelp: function () {
                const oView = this.getView();
                const oWizardModel = oView.getModel("wizardModel");

                const aAllData = oView.getModel("LocMrpProductsModel").getData();
                const aSelectedProducts = oWizardModel.getProperty("/selectedProducts") || [];
                const aSelectedMrp = oWizardModel.getProperty("/selectedMrpGroups") || [];
                const aSelectedMat = oWizardModel.getProperty("/selectedMaterialTypes") || [];

                let aFiltered = aAllData;

                if (aSelectedProducts.length > 0) {
                    const p = aSelectedProducts.map(x => x.PRODUCT_ID);
                    aFiltered = aFiltered.filter(i => p.includes(i.PRODUCT_ID));
                }

                if (aSelectedMrp.length > 0) {
                    const m = aSelectedMrp;
                    aFiltered = aFiltered.filter(i => m.includes(i.MRP_GROUP));
                }

                if (aSelectedMat.length > 0) {
                    const aMT = oView.getModel("MaterialTypesModel").getData();
                    let validLocs = aMT.filter(mt => aSelectedMat.includes(mt.PROD_TYPE))
                        .map(mt => mt.LOCATION_ID);
                    aFiltered = aFiltered.filter(i => validLocs.includes(i.LOCATION_ID));
                }

                const aUniqueLocs = this._getUnique(aFiltered, "LOCATION_ID").filter(o => o.LOCATION_ID);

                if (!this.oLocationVHD) {
                    this.oLocationVHD = sap.ui.xmlfragment(
                        oView.getId(),
                        "vcpapp.vcpuserappvisibilityrole.fragment.locationVhd",
                        this
                    );
                    oView.addDependent(this.oLocationVHD);
                }
                this.byId("searchLocationVhd").setValue("")
                this.oLocationVHD.setModel(new sap.ui.model.json.JSONModel(aUniqueLocs), "locationModel");

                //preselect Preselect already chosen location
                this.oLocationVHD.attachAfterOpen(() => {
                    const oTable = this.byId("locationVhdTable");
                    const aSelected = oWizardModel.getProperty("/selectedLocations");
                    oTable?.getItems().forEach(item => {
                        const obj = item.getBindingContext("locationModel").getObject();
                        const selected = aSelected.some(l => l.LOCATION_ID === obj.LOCATION_ID);
                        item.setSelected(selected);
                    });
                    this.onLocationVhdSelectionChange()
                });
                this.oLocationVHD.open();
            },

            locationChange: function (oEvent) {
                const oWizardModel = this.getView().getModel("wizardModel");
                let aLoc = oWizardModel.getProperty("/selectedLocations")
                if (aLoc && aLoc.length > 0 && oEvent.mParameters.type == 'removed') {
                    let iIndex = aLoc.findIndex(f => f.LOCATION_ID == oEvent.mParameters.removedTokens[0].mProperties.text);
                    if (iIndex != -1) {
                        aLoc.splice(iIndex, 1);
                    }
                }

                oWizardModel.setProperty("/selectedLocations", aLoc);
                oWizardModel.refresh();
            },

            productChange: function (oEvent) {
                const oWizardModel = this.getView().getModel("wizardModel");
                let aProd = oWizardModel.getProperty("/selectedProducts")
                if (aProd && aProd.length > 0 && oEvent.mParameters.type == 'removed') {
                    let iIndex = aProd.findIndex(f => f.PRODUCT_ID == oEvent.mParameters.removedTokens[0].mProperties.text);
                    if (iIndex != -1) {
                        aProd.splice(iIndex, 1);
                    }
                }

                oWizardModel.setProperty("/selectedProducts", aProd);
                oWizardModel.refresh();
            },
            onLocationVHCancel: function () {
                this.oLocationVHD.close()
            },

            onLocationVHConfirm: function () {
                const oWizardModel = this.getView().getModel("wizardModel");
                const oTable = this.byId("locationVhdTable");

                const aSel = oTable.getSelectedItems()
                    .map(i => i.getBindingContext("locationModel").getObject())
                    .map(o => ({ LOCATION_ID: o.LOCATION_ID }));

                oWizardModel.setSizeLimit(aSel.length);
                oWizardModel.refresh(true);

                oWizardModel.setProperty("/selectedLocations", aSel);
                this.oLocationVHD.close();
            },



            //ProductVhd
            onProductValueHelp: function () {

                if (this.oProductVHD) {
                    this.oProductVHD.destroy();
                }

                this.oProductVHD = sap.ui.xmlfragment(
                    this.getView().getId(),
                    "vcpapp.vcpuserappvisibilityrole.fragment.productVhd",
                    this
                );
                this.getView().addDependent(this.oProductVHD);

                this.oProductVHD.open();
                this.byId("productVhdTable").setBusy(true);

                const oView = this.getView();
                const oWizardModel = oView.getModel("wizardModel");

                const aAllData = oView.getModel("LocMrpProductsModel").getData();

                const aSelLocs = oWizardModel.getProperty("/selectedLocations") || [];
                const aSelMrp = oWizardModel.getProperty("/selectedMrpGroups") || [];
                const aSelMat = oWizardModel.getProperty("/selectedMaterialTypes") || [];

                let aFiltered = aAllData;

                if (aSelLocs.length > 0) {
                    const l = aSelLocs.map(x => x.LOCATION_ID);
                    aFiltered = aFiltered.filter(i => l.includes(i.LOCATION_ID));
                }

                if (aSelMrp.length > 0) {
                    aFiltered = aFiltered.filter(i => aSelMrp.includes(i.MRP_GROUP));
                }

                if (aSelMat.length > 0) {
                    const aMT = oView.getModel("MaterialTypesModel").getData();
                    let validProducts = aMT.filter(mt => aSelMat.includes(mt.PROD_TYPE))
                        .map(mt => mt.PRODUCT_ID);
                    aFiltered = aFiltered.filter(i => validProducts.includes(i.PRODUCT_ID));
                }

                const aUniqueProds = this._getUnique(aFiltered, "PRODUCT_ID").filter(o => o.PRODUCT_ID);



                this.oProductVHD.setModel(new sap.ui.model.json.JSONModel(aUniqueProds), "productModel");
                var oModel = new sap.ui.model.json.JSONModel(aUniqueProds);
                oModel.setSizeLimit(aUniqueProds.length);
                this.byId("searchProductVhd").setValue("")
                this.byId("productVhdTable").setModel(oModel, "productModel");


                // this.oProductVHD.open();

                // Preselect already chosen items
                this.oProductVHD.attachAfterOpen(() => {
                    const oTable = this.byId("productVhdTable");
                    const aSelected = oWizardModel.getProperty("/selectedProducts");
                    oTable?.getItems().forEach(item => {
                        const obj = item.getBindingContext("productModel").getObject();
                        const selected = aSelected.some(p => p.PRODUCT_ID === obj.PRODUCT_ID);
                        item.setSelected(selected);
                    });
                    this.onProductVhdSelectionChange();

                });
            },

            onTableUpdateFinished: function (oEvent) {
                this.byId("productVhdTable").setBusy(false);
            },

            onProductVHConfirm: function () {
                const oWizardModel = this.getView().getModel("wizardModel");
                const oTable = this.byId("productVhdTable");

                const aSel = oTable.getSelectedItems()
                    .map(i => i.getBindingContext("productModel").getObject())
                    .map(o => ({ PRODUCT_ID: o.PRODUCT_ID }));

                oWizardModel.setSizeLimit(aSel.length);
                oWizardModel.refresh(true);

                oWizardModel.setProperty("/selectedProducts", aSel);
                this.onProductVHCancel();
            },

            onProductVHCancel: function () {
                var table = this.byId("productVhdTable");
                table.unbindItems();        // remove 4000 rows
                table.destroyItems();       // optional but faster
                this.oProductVHD.close();
            },

            // Search items in VHD tables
            onSearchProductVhd: function (oEvent) {
                const sQuery = oEvent.getParameter("query").trim()
                const ptable = this.byId("productVhdTable")
                const pBindingItems = ptable.getBinding("items")

                if (sQuery) {
                    const pFilter = [
                        new sap.ui.model.Filter("PRODUCT_ID", sap.ui.model.FilterOperator.Contains, sQuery)
                    ]
                    pBindingItems.filter(pFilter)
                }
                else {
                    pBindingItems.filter([])
                }

            },
            onSearchLocationVhd: function (oEvent) {
                const sQuery = oEvent.getParameter("query").trim()
                const ltable = this.byId("locationVhdTable")
                const lBindingItems = ltable.getBinding("items")
                if (sQuery) {
                    const lFilter = [
                        new sap.ui.model.Filter("LOCATION_ID", sap.ui.model.FilterOperator.Contains, sQuery)
                    ]
                    lBindingItems.filter(lFilter)
                }
                else {
                    lBindingItems.filter([])
                }
            },

            onMaterialTypeChange: function (oEvent) {
                const oWizardModel = this.getView().getModel("wizardModel");
                const aKeys = oEvent.getSource().getSelectedKeys();
                // const matTypeObj = aKeys.map(i=> ({MATERIAL_TYPE_ID:i}))
                oWizardModel.setProperty("/selectedMaterialTypes", aKeys);
            },

            onMRPGroupChange: function (oEvent) {
                const oWizardModel = this.getView().getModel("wizardModel");
                const aKeys = oEvent.getSource().getSelectedKeys();
                oWizardModel.setProperty("/selectedMrpGroups", aKeys);
                // this.onMaterialTypeDropdownOpen();
            },

            _getUnique: function (arr, key) {
                return [...new Map(arr.map(item => [item[key], item])).values()];
            },


            // When click on Check box  
            onClick: function (oEvent) {
                if (oEvent.getSource().getSelected() === true) {
                    var otab = that.byId("otabUAV").getSelectedItems()
                    if (otab.length === 0) {
                        that.onAfterRendering();
                        oEvent.getSource().setSelected(false);
                        MessageToast.show("Select User")
                    }
                }
                if (oEvent.getSource().getSelected() === false) {
                    var otab = that.byId("otabUAV").getSelectedItems()
                    if (otab.length === 0) {
                        oEvent.getSource().setSelected(true);
                        that.onAfterRendering();
                        MessageToast.show("Select User")

                    }
                }
                //  that.onAfterRendering();
            },
            // When click on table selection item
            onBtnSelect: function () {
                var oTab = that.byId("otabUAV").getSelectedItems();
                if (oTab.length > 1) {
                    MessageToast.show("Please select one user for create, update & delete");
                    // that.byId("idAddUAV").setEnabled(true);
                    that.byId("idCopyUAV").setEnabled(false);

                    that.onAfterRendering();
                    return false
                }
                if (oTab.length === 0) {
                    // that.byId("idAddUAV").setEnabled(true);
                    that.byId("idCopyUAV").setEnabled(false);

                }
                if (oTab.length === 1) {
                    // that.byId("idAddUAV").setEnabled(false);
                    that.byId("idCopyUAV").setEnabled(true);
                }
            },
            // form validation
            validateForm: function () {
                var checkbox = sap.ui.getCore().byId("Read_Check1UAV");
                if (checkbox.checked) {
                    // The checkbox is checked, allow form submission.
                    sap.ui.getCore().byId("dialog1UAV").submit();
                } else {
                    // The checkbox is not checked, show an error message or take other actions.
                    MessageToast.show("Read check box must be selected as true");
                    return false;
                }
            },

            // Create Fragment
            onCreate: function (oEvent) {

                if (!that.oCreateDialog) {
                    that.oCreateDialog = sap.ui.xmlfragment("vcpapp.vcpuserappvisibilityrole.view.Parameter1", that);
                }
                sap.ui.getCore().byId("User1UAV").setValue("");
                that.oCreateDialog.open();
            },

            // Copy Fragment
            onCopy: function () {
                var oTab = that.byId("otabUAV").getSelectedItems();
                if (oTab.length === 0) {
                    MessageToast.show("Select user");
                    return false;
                }
                sap.ui.core.BusyIndicator.show(0);
                if (!that.newCopyfragment) {
                    that.newCopyfragment = sap.ui.xmlfragment("vcpapp.vcpuserappvisibilityrole.view.Parameter", that);
                }
                sap.ui.getCore().byId("User2UAV").setValue("");
                that.oModel.read("/getAssignedUserRoles", {
                    filters: [new sap.ui.model.Filter("USER", "EQ", oTab[0].getBindingContext().getObject().USER)],
                    sorters: [
                        new sap.ui.model.Sorter("ROLE_NAME", false) // Ascending Order
                    ],
                    success: (oData) => {
                        sap.ui.core.BusyIndicator.hide();
                        var oJSONModel = new sap.ui.model.json.JSONModel();
                        oJSONModel.setData({
                            aItems: oData.results
                        });
                        oJSONModel.setSizeLimit(oData.results.length);
                        sap.ui.getCore().byId("tblUserRoles").setModel(oJSONModel);
                        that.newCopyfragment.open();
                    },
                    error: () => {
                        sap.ui.core.BusyIndicator.hide();
                    }
                });



            },

            onEmailLiveChange: function (oEvent) {
                var email = sap.ui.getCore().byId("User1UAV").getValue().trim();
                const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if ((!email || !emailPattern.test(email))) {
                    sap.ui.getCore().byId("User1UAV").setValueState(sap.ui.core.ValueState.Error);
                    sap.ui.getCore().byId("User1UAV").setValueStateText("Enter a valid Email ID");
                    return false
                }
                else {
                    sap.ui.getCore().byId("User1UAV").setValueState(sap.ui.core.ValueState.Success);
                    sap.ui.getCore().byId("User1UAV").setValueStateText("");
                }
                for (var i = 0; i < aResults.length; i++) {
                    if (aResults[i].USER === email) {
                        MessageToast.show("User is already registered");
                        sap.ui.getCore().byId("User1UAV").setValueState(sap.ui.core.ValueState.Error);
                        return false
                    }
                }
            },

            onCopyLiveChange: function (oEvent) {
                var email = sap.ui.getCore().byId("User2UAV").getValue().trim();
                const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (email === "") {
                    sap.ui.getCore().byId("User2UAV").setValueState(sap.ui.core.ValueState.None);
                    sap.ui.getCore().byId("User2UAV").setValueStateText("");
                    return false
                }
                else if ((!email || !emailPattern.test(email))) {
                    sap.ui.getCore().byId("User2UAV").setValueState(sap.ui.core.ValueState.Error);
                    sap.ui.getCore().byId("User2UAV").setValueStateText("Enter a valid Email ID");
                    return false
                }
                else {
                    sap.ui.getCore().byId("User2UAV").setValueState(sap.ui.core.ValueState.Success);
                    sap.ui.getCore().byId("User2UAV").setValueStateText("");
                }
                for (var i = 0; i < aResults.length; i++) {
                    if (aResults[i].USER === email) {
                        MessageToast.show("User is already registered");
                        sap.ui.getCore().byId("User2UAV").setValueState(sap.ui.core.ValueState.Error);
                        return false
                    }
                }
            },

            // user creating function
            for_Create: function () {
                that.onEmailLiveChange();
                var oCopy = {}, loadArray = [];
                oCopy.oUser1 = sap.ui.getCore().byId("User1UAV").getValue().trim();


                if (oCopy.oUser1 === "" || sap.ui.getCore().byId("User1UAV").getValueState() == "Error") {
                    sap.ui.getCore().byId("User1UAV").setValueState(sap.ui.core.ValueState.Error);
                    MessageToast.show("Please enter valid User Email")
                    return false
                }
                for (var i = 0; i < aResults.length; i++) {
                    if (aResults[i].USER === oCopy.oUser1) {
                        MessageToast.show("User is already registered");
                        sap.ui.getCore().byId("User1UAV").setValue(" ");
                        return false
                    }
                }

                var osend = {};
                osend.USEREMAIL = oCopy.oUser1.trim();
                osend.LEVEL = "E";
                loadArray.push(osend);
                sap.ui.core.BusyIndicator.show(0);
                var oModel = that.getOwnerComponent().getModel('oModel');
                oModel.callFunction('/genUserAppVisibility', {
                    method: "GET",
                    urlParameters: {
                        FLAG: 'C',
                        USERDATA: JSON.stringify(loadArray)
                    },
                    success: function (aData) {
                        sap.ui.core.BusyIndicator.hide();
                        that.onAfterRendering();
                        MessageToast.show("User Creation Successfully")
                        sap.ui.getCore().byId("dialog1UAV").close();
                    },
                    error: function (error) {
                        sap.ui.core.BusyIndicator.hide();
                        console.log(error);
                    }
                });
            },

            onSearch: function (oEvent) {

                var sQuery
                if (typeof oEvent === "string") {
                    sQuery = oEvent.trim();

                }
                else {
                    sQuery = oEvent.getSource().getValue().trim();
                }

                var oTable = this.byId("otabUAV"); // or "otabUAV" if sap.m.Table
                var oBinding = oTable.getBinding("rows") || oTable.getBinding("items");

                if (sQuery) {
                    var oFilter = new sap.ui.model.Filter("USER", sap.ui.model.FilterOperator.Contains, sQuery);
                    oBinding.filter([oFilter]);
                } else {
                    oBinding.filter([]); // clear filters
                    sap.ui.core.BusyIndicator.show();
                    that.onAfterRendering();
                    sap.ui.core.BusyIndicator.hide();
                }
            },


            // user copied function
            onCopied: function (oEvent) {
                that.onCopyLiveChange();
                var oCopy = {};
                var loadArray = [];
                oCopy.USEREMAIL = sap.ui.getCore().byId("User2UAV").getValue().trim();
                if (oCopy.USEREMAIL === "" || sap.ui.getCore().byId("User2UAV").getValueState() == "Error") {
                    sap.ui.getCore().byId("User2UAV").setValueState(sap.ui.core.ValueState.Error);
                    MessageToast.show("Please enter valid User Email")
                    return false
                }
                for (var i = 0; i < aResults.length; i++) {
                    if (aResults[i].USER === oCopy.USEREMAIL) {
                        sap.ui.getCore().byId("User2UAV").setValueState(sap.ui.core.ValueState.None);
                        MessageToast.show("User is already registered");
                        sap.ui.getCore().byId("User2UAV").setValue(" ");
                        return false
                    }
                }
                sap.ui.getCore().byId("oCopyUAV").setEnabled(true);

                var osend = {};
                osend.USEREMAIL = oCopy.USEREMAIL.trim()
                osend.LEVEL = "E";

                loadArray.push(osend);
                var aSelRoles = sap.ui.getCore().byId("tblUserRoles").getSelectedItems();
                var oModel = that.getOwnerComponent().getModel('oModel');
                oModel.callFunction('/genUserAppVisibility', {
                    method: "GET",
                    urlParameters: {
                        FLAG: 'C',
                        USERDATA: JSON.stringify(loadArray)
                    },
                    success: function (aData) {
                        if (aSelRoles.length > 0) {
                            aSelRoles.forEach(role => {
                                oModel.create("/getAssignedUserRoles", {
                                    USER: osend.USEREMAIL,
                                    ROLE_NAME: role.getCells()[0].getProperty("text"),
                                    DESCRIPTION: role.getCells()[1].getProperty("text")
                                }, {
                                    success: () => {
                                    }
                                });
                            });
                        }
                        that.onAfterRendering();
                        MessageToast.show("User Created Successfully")
                        sap.ui.getCore().byId("dialogUAV").close();
                    },
                    error: function (error) {
                        console.log(error);
                    }
                });
            },
            // User Delete function
            onDelete: function (oEvent) {
                that = this;
                var loadArray = [];
                var osend = {};
                osend.USEREMAIL = oEvent.getSource().getBindingContext().getObject().USER.trim();
                loadArray.push(osend);

                var sText = `Are you sure you want to delete the User: ${osend.USEREMAIL}?`
                sap.m.MessageBox.warning(sText, {
                    title: "Delete User",
                    actions: [sap.m.MessageBox.Action.YES, sap.m.MessageBox.Action.NO],
                    onClose: function (oAction) {
                        if (oAction === sap.m.MessageBox.Action.YES) {
                            sap.ui.core.BusyIndicator.show(0);
                            var bModel = that.getOwnerComponent().getModel("oModel");
                            bModel.callFunction("/genUserAppVisibility", {
                                method: "GET",
                                urlParameters: {
                                    FLAG: "D",
                                    USERDATA: JSON.stringify(loadArray)
                                },
                                success: function (oData) {
                                    sap.ui.core.BusyIndicator.hide();
                                    that.byId("headSearchUAV").setValue("");
                                    that.onAfterRendering();

                                    MessageToast.show("User Deletion Succesfull")
                                },
                                error: function (_error) {
                                    sap.ui.core.BusyIndicator.hide();
                                    MessageToast.show("Failed to Delete data");
                                },
                            });
                        }
                        else {
                            sap.ui.core.BusyIndicator.hide();
                            that.onAfterRendering();
                        }
                    },
                });

            },

            onCancel: function () {
                that.onAfterRendering();
            },

            onReject: function () {
                if (this.oCreateDialog) {
                    sap.ui.getCore().byId("User1UAV").setValue("");
                    this.oCreateDialog.destroy();
                    delete this.oCreateDialog;
                }
            },

            onReject1: function () {
                if (this.newCopyfragment) {
                    sap.ui.getCore().byId("User2UAV").setValue("");
                    this.newCopyfragment.destroy();
                    delete this.newCopyfragment;
                }

            },
            onNavPress: function () {
                if (sap.ushell && sap.ushell.Container && sap.ushell.Container.getService) {
                    var oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation");
                    // generate the Hash to display 
                    var hash = (oCrossAppNavigator && oCrossAppNavigator.hrefForExternal({
                        target: {
                            semanticObject: "VCPDocument",
                            action: "Display"
                        }
                    })) || "";
                    var oStorage = jQuery.sap.storage(jQuery.sap.storage.Type.local);
                    oStorage.put("nodeId", 69);
                    //Generate a  URL for the second application
                    var url = window.location.href.split('#')[0] + hash;
                    //Navigate to second app
                    sap.m.URLHelper.redirect(url, true);
                }
            },

            //#region Events
            //When Sort button pressed
            OnsortBtnPress: function () {
                if (!that._sortDialog) {
                    that._sortDialog = sap.ui.xmlfragment("vcpapp.vcpuserappvisibilityrole.fragment.SortDialog", that);
                    that.getView().addDependent(that._pDialog);
                }
                that._sortDialog.open();
            },
            //on Confirmation from sort dialog
            onSortConfirm: function (oEvent) {
                var oTable = this.byId("innerRolesTable"),
                    mParams = oEvent.getParameters(),
                    oBinding = oTable.getBinding("items"),
                    sPath,
                    bDescending,
                    aSorters = [];

                sPath = mParams.sortItem.getKey();
                bDescending = mParams.sortDescending;
                aSorters.push(new Sorter(sPath, bDescending));
                oBinding.sort(aSorters);
            },
            //Edit Role
            onEditRole: function (oEvent) {
                sap.ui.core.BusyIndicator.show(0);
                let sSelectedRole = oEvent.getSource().getParent().getParent().getCells()[0].getText();
                that.oModel.read("/getRoles", {
                    filters: [
                        new Filter(
                            "ROLE_NAME",
                            FilterOperator.EQ,
                            sSelectedRole
                        )
                    ],
                    urlParameters: {
                        "$expand": "Details"
                    },
                    success: function (oData) {
                        let oBundle = that.getView().getModel("i18n").getResourceBundle();
                        const sTitle = oBundle.getText("wizardTitleEdit");
                        that.onOpenRoleWizard();
                        that.byId("roleWizardTitle").setText(sTitle);
                        sap.ui.core.BusyIndicator.hide();
                        that.oMode = 'Edit';
                        let aDetails = oData.results[0]?.Details;
                        let oWizard = {
                            roleName: oData.results[0].ROLE_NAME,
                            description: oData.results[0].DESCRIPTION,
                            active: oData.results[0].ACTIVE,
                            selectedLocations: [],
                            selectedMrpGroups: [],
                            selectedMaterialTypes: [],
                            selectedProducts: [],
                            rolePerms: {
                                READ: true,
                                CREATE: false,
                                UPDATE: false,
                                DELETE: false
                            }
                        }
                        //Role Name
                        that.byId("roleNameInput").setEnabled(false);
                        that.byId("roleNameInput").setValueState(sap.ui.core.ValueState.None);
                        that.byId("btnWizardCreate").setVisible(false);
                        if (aDetails && aDetails.results.length > 0) {
                            //Filter by Parameters
                            let el = aDetails.results[0];
                            let aLocations = aDetails.results.filter(f => f.PARAMETER == 'LOCATION_ID');//Locations
                            if (aLocations.length > 0) {
                                //if it is '*'
                                if (aLocations[0].VALUE == '*') {
                                    let allLocations = that._getUnique(that.getView().getModel("LocMrpProductsModel").getData(), "LOCATION_ID");
                                    oWizard.selectedLocations = allLocations.map(o => ({ LOCATION_ID: o.LOCATION_ID }));
                                }
                                else {
                                    oWizard.selectedLocations = aLocations.map(o => ({ LOCATION_ID: o.VALUE }));
                                }
                            }

                            let aMRPGroup = aDetails.results.filter(f => f.PARAMETER == 'MRP_GROUP');//MRP Group
                            if (aMRPGroup.length > 0) {
                                if (aMRPGroup[0].VALUE == '*') {
                                    let allMGroups = that.getView().getModel("LocMrpProductsModel").getData();
                                    allMGroups = that._getUnique(allMGroups, "MRP_GROUP");
                                    oWizard.selectedMrpGroups = allMGroups.map(m => m.MRP_GROUP);
                                    that.byId("idMrpGroupMCB").setSelectedKeys(oWizard.selectedMrpGroups);
                                }
                                else {
                                    oWizard.selectedMrpGroups = aMRPGroup.map(m => m.VALUE);
                                    that.byId("idMrpGroupMCB").setSelectedKeys(oWizard.selectedMrpGroups);
                                }
                                that.onMrpGroupDropdownOpen();

                            }

                            let aMatType = aDetails.results.filter(f => f.PARAMETER == 'MATERIAL_TYPE');//Material Type
                            if (aMatType.length > 0) {
                                if (aMatType[0].VALUE == '*') {
                                    let allMTypes = that.getView().getModel("MaterialTypesModel").getData();
                                    allMTypes = that._getUnique(allMTypes, "PROD_TYPE");
                                    oWizard.selectedMaterialTypes = allMTypes.map(m => m.PROD_TYPE);
                                    that.byId("idMaterialTypeMCB").setSelectedKeys(oWizard.selectedMaterialTypes);
                                }
                                else {
                                    oWizard.selectedMaterialTypes = aMatType.map(m => m.VALUE);
                                    that.byId("idMaterialTypeMCB").setSelectedKeys(oWizard.selectedMaterialTypes);
                                }
                                that.onMaterialTypeDropdownOpen();

                            }

                            let aProducts = aDetails.results.filter(f => f.PARAMETER == 'REF_PRODID');//Configurable Product
                            if (aProducts.length > 0) {
                                if (aProducts[0].VALUE == '*') {
                                    let allProducts = that._getUnique(that.getView().getModel("LocMrpProductsModel").getData(), "PRODUCT_ID");
                                    oWizard.selectedProducts = allProducts.map(o => ({ PRODUCT_ID: o.PRODUCT_ID }));
                                }
                                else {
                                    oWizard.selectedProducts = aProducts.map(o => ({ PRODUCT_ID: o.VALUE }));
                                }
                            }
                            //Checkboxes
                            oWizard.rolePerms.READ = el.READ;
                            oWizard.rolePerms.CREATE = el.CREATE;
                            oWizard.rolePerms.UPDATE = el.UPDATE;
                            oWizard.rolePerms.DELETE = el.DELETE;
                            that.byId("nextwizardBtnID").setEnabled(true);

                        }
                        const buttonModel = that.getView().getModel('buttonModel')
                        buttonModel.setProperty("/nextButtonEnabled", true);
                        that.getView().getModel("wizardModel").setData(oWizard);

                    },
                    error: function (oError) {
                        sap.ui.core.BusyIndicator.hide();
                    }
                });
            },
            //Delete Role - Single Mode
            onSingleDelete: function (oEvent) {
                let sSelectedRole = oEvent.getSource().getParent().getParent().getCells()[0].getText();

                const oDialog = new sap.m.Dialog({
                    title: "Delete Role",
                    type: "Message",
                    content: new sap.m.VBox({
                        items: [
                            new sap.m.Text({
                                text: `Are you sure you want to delete the role "${sSelectedRole}"?`
                            })
                        ]
                    }).addStyleClass("sapUiSmallMarginTop"),

                    buttons: [
                        new sap.m.Button({
                            text: "Yes",
                            type: "Emphasized",
                            press: () => {

                                const spath = `/getRoles('${sSelectedRole}')`
                                that.oModel.remove(spath, {
                                    success: () => {
                                        MessageToast.show("Deletion Successful")
                                        this._loadAllRoles();
                                        oDialog.close();
                                    },
                                    error: (err) => {
                                        MessageToast.show("Error Deleting Roles")
                                    }
                                })

                                //Unassign deleted roles
                                that.deleteAssignedRoles([sSelectedRole]);
                            }
                        }),
                        new sap.m.Button({
                            text: "No",
                            type: "Transparent",
                            press: () => {
                                oDialog.close();
                            }
                        })
                    ],

                    afterClose: function () {
                        oDialog.destroy();
                    }
                });

                oDialog.open();
            },
            toggleSelection: function () {
                let oMode = this.byId("rolesTable").getSelectionMode();
                if (oMode == 'MultiToggle') {
                    this.byId("rolesTable").setSelectionMode("Single");
                    this.byId("idDeleteRole").setVisible(false);
                    this.byId("idDownloadRole").setVisible(false);
                    this.getView().getModel("viewState").setProperty("/multiMode", false);
                }
                else {
                    this.byId("rolesTable").setSelectionMode("MultiToggle");
                    this.byId("idDeleteRole").setVisible(true);
                    this.byId("idDownloadRole").setVisible(true);
                    this.getView().getModel("viewState").setProperty("/multiMode", true);
                }

            },
            //Remove roles assigned to user on role deletion
            deleteAssignedRoles: function (roleName) {
                that.oModel.callFunction('/deleteAssignedRoles', {
                    method: "GET",
                    urlParameters: {
                        ROLES: JSON.stringify(roleName)
                    },
                    success: function (aData) {
                    },
                    error: function (error) {
                        console.log(error.message);
                    }
                });
            },
            //Users Tab, enter/exit full screen
            toggleScreens: function (oEvent) {
                const oButton = oEvent.getSource();
                const oFCL = that.byId("fcl");
                const sCurrentLayout = oFCL.getLayout();
                const bIsFull = (sCurrentLayout === sap.f.LayoutType.MidColumnFullScreen);

                oFCL.setLayout(
                    bIsFull
                        ? sap.f.LayoutType.TwoColumnsMidExpanded
                        : sap.f.LayoutType.MidColumnFullScreen
                );
                oButton.setIcon(
                    bIsFull
                        ? "sap-icon://full-screen"
                        : "sap-icon://exit-full-screen"
                );
                oButton.setTooltip(
                    bIsFull
                        ? "Enter Full-Screen Mode"
                        : "Exit Full-Screen Mode"
                );
            },
            //Users assigned to Role
            usersAssigned: function (oEvent) {
                let sRole = oEvent.getSource().getParent().getParent().getCells()[0].getText();
                sap.ui.core.BusyIndicator.show(0);
                that.oModel.read("/getAssignedUserRoles", {
                    filters: [new sap.ui.model.Filter("ROLE_NAME", "EQ", sRole)],
                    sorters: [
                        new sap.ui.model.Sorter("USER", false)
                    ],
                    success: (oData) => {
                        sap.ui.core.BusyIndicator.hide();
                        if (oData.results.length > 0) {
                            if (!that._oUsersPopover) {
                                that._oUsersPopover = sap.ui.xmlfragment(
                                    "vcpapp.vcpuserappvisibilityrole.fragment.assignedUsers",
                                    that
                                );
                                that.getView().addDependent(that._oUsersPopover);
                            }
                            const oJSONModel = new sap.ui.model.json.JSONModel({
                                Users: oData.results
                            });
                            that._oUsersPopover.setModel(oJSONModel);
                            that._oUsersPopover.openBy(oEvent.getSource());
                        }
                        else {
                            MessageToast.show("Role not assigned to any User");
                        }
                    },
                    error: () => {
                        sap.ui.core.BusyIndicator.hide();
                        MessageToast.show("Failed to load Users");
                    }
                });
            },
            onClosePopover: function () {
                that._oUsersPopover.close();
            },
            //#region  copy Role
            onCopyRole: function () {

                const oTable = this.byId("rolesTable");
                const aSelectedIndices = oTable.getSelectedIndices();
                const oSelected = oTable.getContextByIndex(aSelectedIndices[0]).getObject()
                if (oSelected) {
                    if (!that.newCopyRolefragment) {
                        that.newCopyRolefragment = sap.ui.xmlfragment("vcpapp.vcpuserappvisibilityrole.fragment.copyRole", that);
                    }
                    that.newCopyRolefragment.open();
                    that.selectedRole = oSelected.ROLE_NAME;
                    sap.ui.getCore().byId("copyRoletxt").setValue(that.selectedRole+"_COPY");
                    sap.ui.getCore().byId("btnRoleCopy").setBusy(false);
                    sap.ui.getCore().byId("btnRoleCopy").setEnabled(true);
                }
            },
            onCloseCopyRole: function () {
                if (this.newCopyRolefragment) {
                    this.newCopyRolefragment.destroy();
                    delete this.newCopyRolefragment;
                }
            },
            onDownloadRoles: function () {
                const oTable = this.byId("rolesTable");
                const roleTableSelItems = oTable
                    .getSelectedIndices()
                    .map(i => oTable.getContextByIndex(i).getObject());
                sap.ui.core.BusyIndicator.show(0);
                if (roleTableSelItems.length > 0) {
                    var aRoles = [];
                    roleTableSelItems.map(el => aRoles.push(el.ROLE_NAME));
                    that.oModel.callFunction("/downloadRoles", {
                        urlParameters: {
                            ROLES: JSON.stringify(aRoles)
                        },
                        success: function (aData) {
                            let sFileName = aData.downloadRoles?.fileName;
                            let aBytes = aData.downloadRoles?.data?.data;
                            const uint8 = new Uint8Array(aBytes);
                            const blob = new Blob([uint8], { type: "application/pdf" });
                            const link = document.createElement("a");
                            link.href = URL.createObjectURL(blob);
                            link.download = sFileName;
                            link.click();
                            URL.revokeObjectURL(link.href);
                            MessageToast.show("Roles download successful")
                            that.toggleSelection();
                            sap.ui.core.BusyIndicator.hide();
                        },
                        error: function (error) {
                            sap.ui.core.BusyIndicator.hide();
                        }
                    })
                }
                console.log()
            },
            //Copy fragment role name validation
            RoleNameCheck: function (oEvent) {
                if (sap.ui.getCore().byId("copyRoletxt").getValueState() != 'None') {
                    return;
                }
                let oButton = sap.ui.getCore().byId("btnRoleCopy");
                oButton.setEnabled(false);
                oButton.setBusyIndicatorDelay(0);
                oButton.setBusy(true);
                var sValue = oEvent.getSource().getValue().trim();
                const oModel = this.getOwnerComponent().getModel('oModel');

                var aFilters = [
                    new sap.ui.model.Filter("ROLE_NAME", sap.ui.model.FilterOperator.EQ, sValue.toLowerCase()),
                    new sap.ui.model.Filter("ROLE_NAME", sap.ui.model.FilterOperator.EQ, sValue.toUpperCase())
                ];

                var oFinalFilter = new sap.ui.model.Filter({
                    filters: aFilters,
                    and: false
                });

                oModel.read("/getRoles", {

                    filters: [oFinalFilter],
                    success: function (oData) {
                        oButton.setBusy(false);
                        if (oData.results.length > 0) {
                            oEvent.getSource().setValueState("Error");
                            oEvent.getSource().focus();
                            oEvent.getSource().setValueStateText("Role name already exists");
                        } else {
                            oEvent.getSource().setValueState("None");
                            oButton.setEnabled(true);
                        }
                    },
                    error: function () {
                        console.log("Error reading roles");
                    }
                })
            },
            onCopyRoleInputChange: function (oEvent) {
                const oInput = oEvent.getSource();
                let value = oEvent.getParameter("value").trim();
                let isValid = true
                if (!value) {
                    oInput.setValueState("Error");
                    oInput.setValueStateText("Role Name is required");
                    isValid = false
                }
                else if (!/^[A-Za-z0-9_]+$/.test(value)) {
                    isValid = false;
                    oInput.setValueState("Error");
                    oInput.setValueStateText("Only letters, numbers and under score are allowed");
                }
                else {
                    oInput.setValueState("None");
                }

                if (!isValid) {
                    sap.ui.getCore().byId("btnRoleCopy").setEnabled(false);
                }
            },
            CreateCopyRole: function () {
                //  sap.ui.core.BusyIndicator.show(0);
                that.oModel.read("/getRoles", {
                    filters: [
                        new Filter(
                            "ROLE_NAME",
                            FilterOperator.EQ,
                            that.selectedRole
                        )
                    ],
                    urlParameters: {
                        "$expand": "Details"
                    },
                    success: function (aData) {
                        const curr_TIME = new Date().toLocaleTimeString("en-IN", {
                            hour12: false,
                            timeZone: "Asia/Kolkata"
                        });
                        let aDetails = aData.results[0].Details;
                        let sRole = sap.ui.getCore().byId("copyRoletxt").getValue().trim();
                        if (aDetails.results.length > 0) {
                            aDetails.results.forEach(e => {
                                e.READ = sap.ui.getCore().byId("idcopyRead").getSelected();
                                e.CREATE = sap.ui.getCore().byId("idcopyCreate").getSelected();
                                e.UPDATE = sap.ui.getCore().byId("idcopyUpdate").getSelected();
                                e.DELETE = sap.ui.getCore().byId("idcopyDelete").getSelected();
                                e.ROLE_NAME = sRole;
                            })
                        }
                        const oCopyData = {
                            "ROLE_NAME": sRole,
                            "DESCRIPTION": sap.ui.getCore().byId("copyRoleDesc").getValue().trim(),
                            "CREATED_BY": that.sUser,
                            "CREATED_DATE": new Date().toISOString().split("T")[0],
                            "CREATED_TIME": curr_TIME,
                            "ACTIVE": true,
                            Details: aDetails
                        };
                        that.oModel.create('/getRoles', oCopyData, {
                            success: () => {
                                sap.ui.core.BusyIndicator.hide();
                                MessageToast.show("Role created successfully!")
                                that.onRead()
                                that.onCloseCopyRole();
                            },
                            error: () => {
                                sap.ui.core.BusyIndicator.hide();
                                MessageToast.show("Failed to Create Role")
                            }
                        })

                    },
                    error: function (oError) {
                        sap.ui.core.BusyIndicator.hide();
                    }
                });
            },
            onSelectPDF: function (oEvent) {
                const uploader = this.byId("RolesfileUploader");
                uploader.getFocusDomRef().click();   // Opens system file picker
            },
            onFileChange: function (oEvent) {
                const oFileUploader = oEvent.getSource();
                const oFile = oEvent.getParameter("files")[0];

                if (!oFile) {
                    MessageToast.show("No PDF selected");
                    oFileUploader.setValue("");
                    return;
                }

                const reader = new FileReader();
                reader.onload = (e) => {
                    const bytes = new Uint8Array(e.target.result);
                    const base64Pdf = btoa(
                        bytes.reduce((data, byte) => data + String.fromCharCode(byte), "")
                    );
                    that.oModel.callFunction("/uploadRoles", {
                        urlParameters: {
                            ROLES: base64Pdf,
                            USER: that.sUser
                        },
                        headers: {
                            "Content-Type": "application/json"
                        },
                        success: (data) => {
                            sap.m.MessageToast.show(data.uploadRoles);
                            that._loadAllRoles()
                        },
                        error: (err) => {
                            sap.m.MessageToast.show("Roles Upload failed");
                        }
                    });
                    oFileUploader.setValue("");
                };
                reader.readAsArrayBuffer(oFile);
            },

            //#endregion
            //Create/Update Role
            handleWizardSubmit: function (oFlag) {
                const oWizardModel = this.getView().getModel("wizardModel");
                const roleData = oWizardModel.getData()
                //Convert null to false
                if (roleData.rolePerms) {
                    roleData.rolePerms.READ = (roleData.rolePerms.READ == null) ? false : roleData.rolePerms.READ;
                    roleData.rolePerms.CREATE = (roleData.rolePerms.CREATE == null) ? false : roleData.rolePerms.CREATE;
                    roleData.rolePerms.UPDATE = (roleData.rolePerms.UPDATE == null) ? false : roleData.rolePerms.UPDATE;
                    roleData.rolePerms.DELETE = (roleData.rolePerms.DELETE == null) ? false : roleData.rolePerms.DELETE;
                }
                const now = new Date()
                const curr_DATE = new Date().toISOString().split("T")[0]
                const curr_TIME = now.toLocaleTimeString("en-IN", {
                    hour12: false,
                    timeZone: "Asia/Kolkata"
                });

                const oPayload = {
                    ROLE_NAME: roleData.roleName,
                    DESCRIPTION: roleData.description,
                    ACTIVE: true,
                    CREATED_BY: that.sUser,
                    CREATED_DATE: curr_DATE,
                    CREATED_TIME: curr_TIME,
                    Details: []
                };

                // Collecting Details arr for payload (pass all selected items in each obj for arr)

                //checking all locs selected
                const LocMrpProductsData = this.getView().getModel("LocMrpProductsModel").getData()
                const alluniqLocs = this._getUnique(LocMrpProductsData, "LOCATION_ID");

                if (alluniqLocs.length === roleData.selectedLocations.length) {
                    oPayload.Details.push({
                        ROLE_NAME: roleData.roleName,
                        PARAMETER: "LOCATION_ID",
                        VALUE: "*",
                        ...roleData.rolePerms
                    })
                }
                else {
                    roleData.selectedLocations.forEach(loc => {
                        oPayload.Details.push({
                            ROLE_NAME: roleData.roleName,
                            PARAMETER: "LOCATION_ID",
                            VALUE: loc.LOCATION_ID,
                            ...roleData.rolePerms
                        })
                    })
                }
                //checking all MrpGrps selected
                const alluniqMrpGrps = this._getUnique(LocMrpProductsData, "MRP_GROUP");
                if (alluniqMrpGrps.length === roleData.selectedMrpGroups.length) {
                    oPayload.Details.push({
                        ROLE_NAME: roleData.roleName,
                        PARAMETER: "MRP_GROUP",
                        VALUE: "*",
                        ...roleData.rolePerms
                    })
                }
                else {
                    roleData.selectedMrpGroups.forEach(mrp => {
                        oPayload.Details.push({
                            ROLE_NAME: roleData.roleName,
                            PARAMETER: "MRP_GROUP",
                            VALUE: mrp,
                            ...roleData.rolePerms
                        })
                    })
                }
                //checking all MatTypes selected
                const MaterialTypesData = this.getView().getModel("MaterialTypesModel").getData()
                const alluniqMatTypes = this._getUnique(MaterialTypesData, "PROD_TYPE");
                if (alluniqMatTypes.length === roleData.selectedMaterialTypes.length) {
                    oPayload.Details.push({
                        ROLE_NAME: roleData.roleName,
                        PARAMETER: "MATERIAL_TYPE",
                        VALUE: "*",
                        ...roleData.rolePerms
                    })
                }
                else {
                    roleData.selectedMaterialTypes.forEach(matType => {
                        oPayload.Details.push({
                            ROLE_NAME: roleData.roleName,
                            PARAMETER: "MATERIAL_TYPE",
                            VALUE: matType,
                            ...roleData.rolePerms
                        })
                    })
                }

                //checking all prods selected
                const alluniqProds = this._getUnique(LocMrpProductsData, "PRODUCT_ID");
                if (alluniqProds.length === roleData.selectedProducts.length) {
                    oPayload.Details.push({
                        ROLE_NAME: roleData.roleName,
                        PARAMETER: "REF_PRODID",
                        VALUE: "*",
                        ...roleData.rolePerms
                    })
                }
                else {
                    roleData.selectedProducts.forEach(prod => {
                        oPayload.Details.push({
                            ROLE_NAME: roleData.roleName,
                            PARAMETER: "REF_PRODID",
                            VALUE: prod.PRODUCT_ID,
                            ...roleData.rolePerms
                        })
                    })
                }
                sap.ui.core.BusyIndicator.show(0);
                if (oFlag == 'Create') {
                    that.oModel.create('/getRoles', oPayload, {
                        success: () => {
                            sap.ui.core.BusyIndicator.hide();
                            MessageToast.show("Role created successfully!")
                            that._resetWizard()
                            this.onRead()
                        },
                        error: () => {
                            sap.ui.core.BusyIndicator.hide();
                            MessageToast.show("Failed to Create Role")
                        }
                    })
                }
                else {
                    oPayload.CHANGED_BY = oPayload.CREATED_BY;
                    oPayload.CHANGED_DATE = oPayload.CREATED_DATE;
                    oPayload.CHANGED_TIME = oPayload.CREATED_TIME;
                    delete oPayload.CREATED_BY;
                    delete oPayload.CREATED_DATE;
                    delete oPayload.CREATED_DATE;
                    let sKey = that.oModel.createKey("/getRoles", {
                        ROLE_NAME: oPayload.ROLE_NAME
                    });
                    that.oModel.update(sKey, oPayload, {
                        success: () => {
                            sap.ui.core.BusyIndicator.hide();
                            MessageToast.show("Role updated successfully!");
                            that._resetWizard()
                            this.onRead()
                        },
                        error: (err) => {
                            sap.ui.core.BusyIndicator.hide();
                            MessageToast.show("Failed to Update Role")
                        }
                    });
                }
                return;

            },

            onOpenRoleWizard: function () {
                const oView = this.getView()
                that.oMode = 'Create';
                if (!this.createRoleWizardDialog) {
                    this.createRoleWizardDialog = sap.ui.xmlfragment(oView.getId(), "vcpapp.vcpuserappvisibilityrole.fragment.createRoleWizard", this)
                    oView.addDependent(this.createRoleWizardDialog)
                }


                //Event trigger when focus in mrpgroup
                const oMrpGrpMcbId = this.byId("idMrpGroupMCB");
                if (oMrpGrpMcbId && !oMrpGrpMcbId._focusAttached) {
                    oMrpGrpMcbId.addEventDelegate({
                        onfocusin: (evt) => {
                            if (evt.target.children.length > 0 && evt.target.children[1] && evt.target.children[1].innerHTML.includes("Remove")) {
                                return;
                            } else {
                                this.onMrpGroupDropdownOpen();
                            }
                        }
                    });

                    oMrpGrpMcbId._focusAttached = true;
                }

                //Event trigger when focus in matType
                const oMatTypemcbId = this.byId("idMaterialTypeMCB");

                if (!oMatTypemcbId._eventsAttached) {
                    oMatTypemcbId.addEventDelegate({
                        onfocusin: (evt) => {
                            if (evt.target.children.length > 0 && evt.target.children[1] && evt.target.children[1].innerHTML.includes("Remove")) {
                                return;
                            } else {
                                this.onMaterialTypeDropdownOpen();
                            }
                        }
                    });

                    oMatTypemcbId._eventsAttached = true;
                }


                // sap.ui.getCore().byId(oView.createId("idLocationInput"))
                //     ?.attachTokenUpdate((oEvent) => this.handleTokenRemoval(oEvent, "/selectedLocations", "LOCATION_ID"));

                // sap.ui.getCore().byId(oView.createId("idProductInput"))
                //     ?.attachTokenUpdate((oEvent) => this.handleTokenRemoval(oEvent, "/selectedProducts", "PRODUCT_ID"));


                this.createRoleWizardDialog.open();
                this.byId("roleNameInput").setValueState(sap.ui.core.ValueState.None);
                this.byId("roleNameInput").setValueStateText("");
                that.byId("roleNameInput").setEnabled(true);
                this._oWizard = this.byId("roleWizard");
                this._iSelectedStepIndex = 0;
                this._oSelectedStep = this._oWizard.getSteps()[this._iSelectedStepIndex];
                this.handleButtonsVisibility()
                this.byId("nextwizardBtnID").setEnabled(false)

                let oBundle = this.getView().getModel("i18n").getResourceBundle();
                const sTitle = oBundle.getText("wizardTitleCreate");
                that.byId("roleWizardTitle").setText(sTitle)

                that.byId("idLocationInput").removeAllTokens();
                that.byId("idProductInput").removeAllTokens();
            },
            //#endregion

            //#region Export/Import
            onExportUserRoles: function () {
                const oTable = this.byId("innerRolesTable");
                const oBinding = oTable.getBinding("items");

                const aItems = oTable.getItems();
                if (aItems.length === 0) {
                    return MessageToast.show("No Roles to Export!");

                }

                const oFirstItem = aItems[0];
                const aCells = oFirstItem.getCells();
                const aColumns = [];

                oTable.getColumns().forEach((oCol, i) => {
                    const sLabel = oCol.getHeader().getText();
                    const oCell = aCells[i];

                    const oBindingInfo = oCell.getBindingInfo("text") || oCell.getBindingInfo("value");
                    let sProp = null;

                    if (oBindingInfo) {
                        if (oBindingInfo.parts?.length) {
                            sProp = oBindingInfo.parts[0].path;
                        } else if (oBindingInfo.path) {
                            sProp = oBindingInfo.path;
                        }
                    }

                    if (sProp) {
                        aColumns.push({
                            label: sLabel,
                            property: sProp,
                            type: "string"
                        });
                    }
                });

                const oSettings = {
                    workbook: {
                        columns: aColumns
                    },
                    dataSource: oBinding,
                    fileName: "AssignedRoles.xlsx"
                };

                const oSheet = new sap.ui.export.Spreadsheet(oSettings);

                oSheet.build().finally(() => {
                    oSheet.destroy();
                });
            },
            onExportUsers: function () {
                that.byId("headSearchUAV").setValue("");

                const oTable = this.byId("otabUAV");
                const oBinding = oTable.getBinding("items");

                oBinding.filter([]);

                const aItems = oTable.getItems();
                if (aItems.length === 0) {
                    return MessageToast.show("No Roles to Export!");
                }

                const aFirstRowCells = aItems[0].getCells();
                const aColumns = [];

                oTable.getColumns().forEach((oCol, i) => {

                    const sLabel = oCol.getHeader().getText();

                    if (i === 0) {

                        const oCell = aFirstRowCells[i];

                        // try multiple binding types
                        const oBindingInfo =
                            oCell.getBindingInfo("text") ||
                            oCell.getBindingInfo("title");

                        if (oBindingInfo?.parts?.length) {

                            const sPath = oBindingInfo.parts[0].path;

                            aColumns.push({
                                label: sLabel,
                                property: sPath,
                                type: "string"
                            });
                        }
                    }
                });


                const oSettings = {
                    workbook: {
                        columns: aColumns
                    },
                    dataSource: oBinding,
                    fileName: "Users.xlsx"
                };

                const oSheet = new sap.ui.export.Spreadsheet(oSettings);
                oSheet.build().finally(() => oSheet.destroy());
            },
            //Section Import Roles
            onImportUserRoles: function () {
                const oFU = this.byId("roleFileUploader");
                const oFileInput = oFU.getFocusDomRef();
                if (oFileInput) {
                    oFileInput.click();
                }
            },
            onRoleFileSelected: function (oEvent) {
                const oFileUploader = oEvent.getSource();
                const oFile = oEvent.getParameter("files")[0];
                //Allowing only xlsx files
                if (!oFile || !oFile.name.endsWith(".xlsx")) {
                    MessageToast.show("Please select a valid .xlsx file");
                    oFileUploader.setValue("");
                    return
                }
                sap.ui.core.BusyIndicator.show(0);
                const reader = new FileReader();
                reader.onload = (e) => {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: "array" });

                    // Get first sheet
                    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                    const jsonData = XLSX.utils.sheet_to_json(firstSheet);

                    if (jsonData.length == 0) {
                        return MessageToast.show("Please upload valid Document")
                    }
                    that.oModel.callFunction('/importRoles', {
                        urlParameters: {
                            ROLES: JSON.stringify(jsonData),
                            USER: that._sUseremail
                        },
                        success: function (aData) {
                            sap.ui.core.BusyIndicator.hide();
                            MessageToast.show(aData.importRoles);
                            that._loadAssignedUserRoles({ USER: that._sUseremail });
                        },
                        error: function (error) {
                            sap.ui.core.BusyIndicator.hide();
                        }
                    });
                    oFileUploader.setValue("");
                };
                reader.readAsArrayBuffer(oFile);
            },
            //#endregion

            onProductVhdSelectionChange() {
                const oTable = this.byId("productVhdTable");
                const iSelected = oTable.getSelectedItems().length;
                const iTotal = oTable.getItems().length;
                this.byId("productVhdTableTitle").setText("Products (" + iSelected + "/" + iTotal + ")");
            },
            onLocationVhdSelectionChange() {
                const oTable = this.byId("locationVhdTable");
                const iSelected = oTable.getSelectedItems().length;
                const iTotal = oTable.getItems().length;
                this.byId("locVhdTableTitle").setText("Locations (" + iSelected + "/" + iTotal + ")");
            },
            extractNameFromEmail: function (email) {
                if (!email) {
                    return "";
                }
                return email.split("@")[0];
            }
        });
    });
