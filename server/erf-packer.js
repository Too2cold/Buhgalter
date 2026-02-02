/**
 * ERF Packer - Creates 1C:Enterprise 8.3 container files
 * Format compatible with version 8.3.16+
 */

const zlib = require('zlib');

class ErfPacker {
    constructor() {
        // Container constants
        this.SIGNATURE = 0x7FFFFFFF;
        this.BLOCK_SIZE = 512;
        this.PAGE_SIZE = 4096;
    }

    /**
     * Pack report components into .erf container
     * @param {Object} components - Report components (module, form, dcs)
     * @returns {Buffer} ERF file buffer
     */
    async pack(components) {
        const files = [];

        // Root file - metadata
        files.push({
            name: 'root',
            data: this.createRootFile(components.name)
        });

        // Version file
        files.push({
            name: 'version',
            data: Buffer.from('830016\r\n', 'utf8')
        });

        // Report container
        const reportContainer = await this.createReportContainer(components);
        files.push({
            name: components.name || 'Report',
            data: reportContainer
        });

        // Pack all files into container
        return this.packContainer(files);
    }

    /**
     * Create root metadata file
     */
    createRootFile(reportName) {
        const content = `{1,
{0,0,{0},0},
{1,"${reportName || 'Report'}","",""}
}`;
        return Buffer.from(content, 'utf8');
    }

    /**
     * Create report container with all components
     */
    async createReportContainer(components) {
        const innerFiles = [];

        // Report module
        if (components.module) {
            innerFiles.push({
                name: 'module',
                data: Buffer.from(components.module, 'utf8')
            });
        }

        // DCS schema (СКД)
        if (components.dcsXml) {
            innerFiles.push({
                name: 'scheme',
                data: Buffer.from(components.dcsXml, 'utf8')
            });
        }

        // Report properties
        const props = this.createReportProperties(components);
        innerFiles.push({
            name: 'properties',
            data: Buffer.from(props, 'utf8')
        });

        return this.packContainer(innerFiles, false);
    }

    /**
     * Create report properties
     */
    createReportProperties(components) {
        return `{1,0,
{"${components.name || 'Report'}","",""},
{0},
{0},
{1,1,1}
}`;
    }

    /**
     * Pack files into container format
     * @param {Array} files - Array of {name, data} objects
     * @param {boolean} compress - Whether to compress file contents
     */
    packContainer(files, compress = true) {
        const buffers = [];
        const toc = []; // Table of contents

        // Calculate header size
        const headerSize = 16;
        let offset = headerSize;

        // Build TOC and compress files
        for (const file of files) {
            const nameBuffer = Buffer.from(file.name + '\0', 'utf16le');
            let contentBuffer = file.data;

            if (compress && contentBuffer.length > 0) {
                contentBuffer = zlib.deflateRawSync(contentBuffer);
            }

            toc.push({
                name: file.name,
                nameOffset: offset,
                nameSize: nameBuffer.length,
                contentOffset: 0, // Will be set later
                contentSize: contentBuffer.length,
                originalSize: file.data.length,
                nameBuffer,
                contentBuffer
            });

            offset += this.alignToBlock(nameBuffer.length);
        }

        // Set content offsets
        for (const entry of toc) {
            entry.contentOffset = offset;
            offset += this.alignToBlock(entry.contentBuffer.length);
        }

        // Build container
        // Header (16 bytes)
        const header = Buffer.alloc(16);
        header.writeUInt32LE(this.SIGNATURE, 0);
        header.writeUInt32LE(this.BLOCK_SIZE, 4);
        header.writeUInt32LE(files.length, 8);
        header.writeUInt32LE(0, 12); // Reserved
        buffers.push(header);

        // TOC entries
        const tocBuffer = Buffer.alloc(files.length * 24);
        for (let i = 0; i < toc.length; i++) {
            const entry = toc[i];
            const pos = i * 24;
            tocBuffer.writeUInt32LE(entry.nameOffset, pos);
            tocBuffer.writeUInt32LE(entry.nameSize, pos + 4);
            tocBuffer.writeUInt32LE(entry.contentOffset, pos + 8);
            tocBuffer.writeUInt32LE(entry.contentSize, pos + 12);
            tocBuffer.writeUInt32LE(entry.originalSize, pos + 16);
            tocBuffer.writeUInt32LE(0, pos + 20); // Flags
        }
        buffers.push(tocBuffer);

        // Padding to align
        const currentSize = header.length + tocBuffer.length;
        if (currentSize < headerSize) {
            buffers.push(Buffer.alloc(headerSize - currentSize));
        }

        // File names
        for (const entry of toc) {
            buffers.push(entry.nameBuffer);
            const padding = this.alignToBlock(entry.nameBuffer.length) - entry.nameBuffer.length;
            if (padding > 0) {
                buffers.push(Buffer.alloc(padding));
            }
        }

        // File contents
        for (const entry of toc) {
            buffers.push(entry.contentBuffer);
            const padding = this.alignToBlock(entry.contentBuffer.length) - entry.contentBuffer.length;
            if (padding > 0) {
                buffers.push(Buffer.alloc(padding));
            }
        }

        return Buffer.concat(buffers);
    }

    /**
     * Align size to block boundary
     */
    alignToBlock(size) {
        return Math.ceil(size / this.BLOCK_SIZE) * this.BLOCK_SIZE || this.BLOCK_SIZE;
    }
}

module.exports = ErfPacker;
