const express = require("express");
const path = require("path");
const mongoose = require("mongoose");
const XLSX = require("xlsx");
const fs = require("fs");

const app = express();

/* 🔥 IMPORTANT FOR RENDER */
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

/* 🔥 CHANGE THIS AFTER ATLAS SETUP */
mongoose.connect("mongodb://127.0.0.1:27017/itarhmDB")
.then(() => console.log("🔥 MongoDB Connected"))
.catch(err => console.log(err));

/* ================= SCHEMAS ================= */

const ServiceSchema = new mongoose.Schema({
    name: String,
    serialNumber: String,
    issue: String,
    technician: String,
    status: String,
    date: { type: Date, default: Date.now }
});
const Service = mongoose.model("Service", ServiceSchema);

const LeadSchema = new mongoose.Schema({
    name: String,
    phone: String,
    query: String,
    source: String,
    attendedBy: String,
    solution: String,
    date: { type: Date, default: Date.now }
});
const Lead = mongoose.model("Lead", LeadSchema);

/* ================= EXCEL ================= */

function saveToExcel(data, fileName){

    let workbook;
    let worksheet;

    if(fs.existsSync(fileName)){
        workbook = XLSX.readFile(fileName);
        worksheet = workbook.Sheets["Sheet1"];
        let existing = XLSX.utils.sheet_to_json(worksheet);
        existing.push(data);
        worksheet = XLSX.utils.json_to_sheet(existing);
        workbook.Sheets["Sheet1"] = worksheet;
    } else {
        workbook = XLSX.utils.book_new();
        worksheet = XLSX.utils.json_to_sheet([data]);
        XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");
    }

    XLSX.writeFile(workbook, fileName);
}

/* ================= APIs ================= */

app.post("/save-service", async (req, res) => {

    const service = new Service(req.body);
    await service.save();

    saveToExcel({ ...req.body, Type: "Service", Date: new Date() }, "service.xlsx");

    res.send("Service Saved ✅");
});

app.post("/save-lead", async (req, res) => {

    const lead = new Lead(req.body);
    await lead.save();

    saveToExcel({ ...req.body, Type: "Lead", Date: new Date() }, "lead.xlsx");

    res.send("Lead Saved ✅");
});

app.get("/all-services", async (req, res) => {
    res.json(await Service.find());
});

app.get("/all-leads", async (req, res) => {
    res.json(await Lead.find());
});

app.get("/search/:serial", async (req, res) => {
    res.json(await Service.find({ serialNumber: req.params.serial }));
});

app.get("/dashboard", async (req, res) => {

    const { from, to } = req.query;

    let filter = {};

    if(from && to){
        filter.date = {
            $gte: new Date(from),
            $lte: new Date(to)
        };
    }

    const services = await Service.find(filter);
    const leads = await Lead.find(filter);

    res.json({
        services: services.length,
        leads: leads.length,
        completed: services.filter(s=>s.status==="Completed").length,
        notdone: services.filter(s=>s.status==="Not Done").length
    });
});

/* ================= START ================= */

app.listen(PORT, "0.0.0.0", () => {
    console.log("🔥 Server Running");
});