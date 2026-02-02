/**
 * 1C Report Constructor - Backend Server
 * Generates .erf files for 1C:Enterprise 8.3
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const ErfPacker = require('./erf-packer');
const ReportBuilder = require('./report-builder');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Serve static files from parent directory
app.use(express.static(path.join(__dirname, '..')));

/**
 * Health check
 */
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', version: '1.0.0' });
});

/**
 * Generate XML schema (СКД)
 */
app.post('/api/generate-xml', (req, res) => {
    try {
        const reportData = req.body;
        const builder = new ReportBuilder(reportData);
        const xml = builder.generateDCSXml();

        res.json({
            success: true,
            xml: xml,
            filename: `${reportData.name || 'report'}_schema.xml`
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * Generate .erf file
 */
app.post('/api/generate-erf', async (req, res) => {
    try {
        const reportData = req.body;
        const builder = new ReportBuilder(reportData);
        const packer = new ErfPacker();

        // Build report components
        const components = builder.buildReportComponents();

        // Pack into .erf container
        const erfBuffer = await packer.pack(components);

        // Send as file download
        const filename = `${reportData.name || 'Report'}.erf`;
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
        res.send(erfBuffer);

    } catch (error) {
        console.error('ERF generation error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * Get available templates
 */
app.get('/api/templates', (req, res) => {
    const templates = require('./templates');
    res.json({ success: true, templates });
});

// Start server
app.listen(PORT, () => {
    console.log(`\n🚀 1C Report Constructor Server`);
    console.log(`   http://localhost:${PORT}`);
    console.log(`\n📊 API Endpoints:`);
    console.log(`   POST /api/generate-xml  - Generate XML schema`);
    console.log(`   POST /api/generate-erf  - Generate .erf file`);
    console.log(`   GET  /api/templates     - Get report templates\n`);
});
