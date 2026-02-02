/**
 * 1C Report Constructor - Main Application
 * AI-powered report constructor for 1C:Enterprise 8.3
 */

class ReportApp {
    constructor() {
        // API Server URL
        this.API_URL = 'http://localhost:3001';

        // State
        this.currentReport = {
            name: "НовыйОтчет",
            description: "",
            dataSource: "query",
            query: "",
            fields: [],
            groupings: [],
            parameters: []
        };

        this.chatHistory = [];
        this.generator = new ReportGenerator();

        // Initialize
        this.initializeElements();
        this.bindEvents();
        this.updatePreview();
        this.checkServerStatus();
    }

    /**
     * Initialize DOM element references
     */
    initializeElements() {
        // Navigation
        this.navItems = document.querySelectorAll('.nav-item');

        // Chat
        this.chatMessages = document.getElementById('chat-messages');
        this.chatInput = document.getElementById('chat-input');
        this.btnSend = document.getElementById('btn-send');
        this.btnClearChat = document.getElementById('btn-clear-chat');

        // Editor
        this.reportName = document.getElementById('report-name');
        this.reportDesc = document.getElementById('report-desc');
        this.dataSource = document.getElementById('data-source');
        this.queryText = document.getElementById('query-text');
        this.fieldsList = document.getElementById('fields-list');
        this.groupingsList = document.getElementById('groupings-list');
        this.paramsList = document.getElementById('params-list');

        // Buttons
        this.btnPreview = document.getElementById('btn-preview');
        this.btnExport = document.getElementById('btn-export');
        this.btnExportErf = document.getElementById('btn-export-erf');
        this.btnAddField = document.getElementById('btn-add-field');
        this.btnAddFieldBottom = document.getElementById('btn-add-field-bottom');
        this.btnAddGrouping = document.getElementById('btn-add-grouping');
        this.btnAddParam = document.getElementById('btn-add-param');
        this.btnRefreshPreview = document.getElementById('btn-refresh-preview');

        // Modals
        this.exportModal = document.getElementById('export-modal');
        this.addFieldModal = document.getElementById('add-field-modal');

        // Export modal elements
        this.xmlPreview = document.getElementById('xml-preview');
        this.exportFilename = document.getElementById('export-filename');
        this.btnCopyXml = document.getElementById('btn-copy-xml');
        this.btnDownloadXml = document.getElementById('btn-download-xml');

        // Add field modal elements
        this.fieldNameInput = document.getElementById('field-name');
        this.fieldTitleInput = document.getElementById('field-title');
        this.fieldTypeSelect = document.getElementById('field-type');
        this.fieldIsResource = document.getElementById('field-is-resource');
        this.btnConfirmAddField = document.getElementById('btn-confirm-add-field');

        // Preview
        this.previewContent = document.getElementById('preview-content');
    }

    /**
     * Bind event listeners
     */
    bindEvents() {
        // Navigation
        this.navItems.forEach(item => {
            item.addEventListener('click', (e) => this.handleNavClick(e));
        });

        // Chat
        this.btnSend.addEventListener('click', () => this.sendMessage());
        this.chatInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
        this.btnClearChat.addEventListener('click', () => this.clearChat());

        // Quick action buttons in chat
        document.querySelectorAll('.quick-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const template = e.target.dataset.template;
                if (template) {
                    this.applyTemplate(template);
                }
            });
        });

        // Template cards in Templates tab
        document.querySelectorAll('.template-card').forEach(card => {
            card.addEventListener('click', (e) => {
                const template = card.dataset.template;
                if (template) {
                    this.applyTemplate(template);
                    // Switch to constructor tab
                    document.querySelector('[data-tab="constructor"]').click();
                    this.addChatMessage('assistant', `✅ Шаблон применён! Можете редактировать структуру отчёта.`);
                }
            });
        });

        // Editor inputs
        this.reportName.addEventListener('input', (e) => {
            this.currentReport.name = e.target.value;
        });
        this.reportDesc.addEventListener('input', (e) => {
            this.currentReport.description = e.target.value;
        });
        this.dataSource.addEventListener('change', (e) => {
            this.currentReport.dataSource = e.target.value;
        });
        this.queryText.addEventListener('input', (e) => {
            this.currentReport.query = e.target.value;
        });

        // Add buttons
        this.btnAddField.addEventListener('click', () => this.showAddFieldModal());
        this.btnAddFieldBottom.addEventListener('click', () => this.showAddFieldModal());
        this.btnAddGrouping.addEventListener('click', () => this.showAddGroupingPrompt());
        this.btnAddParam.addEventListener('click', () => this.showAddParamPrompt());

        // Modal close buttons
        document.querySelectorAll('.modal-close, .modal-backdrop').forEach(el => {
            el.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                if (modal) this.closeModal(modal);
            });
        });

        // Add field modal confirm
        this.btnConfirmAddField.addEventListener('click', () => this.confirmAddField());

        // Preview
        this.btnPreview.addEventListener('click', () => this.updatePreview());
        this.btnRefreshPreview.addEventListener('click', () => this.updatePreview());

        // Export
        this.btnExport.addEventListener('click', () => this.showExportModal());
        this.btnExportErf.addEventListener('click', () => this.downloadErf());
        this.btnCopyXml.addEventListener('click', () => this.copyXmlToClipboard());
        this.btnDownloadXml.addEventListener('click', () => this.downloadXml());
    }

    /**
     * Handle navigation click
     */
    handleNavClick(e) {
        const item = e.currentTarget;
        const tab = item.dataset.tab;

        this.navItems.forEach(nav => nav.classList.remove('active'));
        item.classList.add('active');

        // Update page title
        const titles = {
            constructor: 'Конструктор отчетов',
            templates: 'Шаблоны отчетов',
            history: 'История'
        };
        document.getElementById('page-title').textContent = titles[tab] || 'Конструктор';

        // Switch tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.style.display = 'none';
        });
        const tabContent = document.getElementById(`tab-${tab}`);
        if (tabContent) {
            tabContent.style.display = '';
        }
    }

    /**
     * Send chat message
     */
    sendMessage() {
        const text = this.chatInput.value.trim();
        if (!text) return;

        // Add user message
        this.addChatMessage('user', text);
        this.chatInput.value = '';

        // Process with AI
        this.processAIResponse(text);
    }

    /**
     * Add message to chat
     */
    addChatMessage(role, content, quickActions = null) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${role}`;

        const avatar = role === 'assistant' ? '🤖' : '👤';

        let html = `
            <div class="message-avatar">${avatar}</div>
            <div class="message-content">
                <p>${this.escapeHtml(content)}</p>
        `;

        if (quickActions) {
            html += `<div class="quick-actions">`;
            quickActions.forEach(action => {
                html += `<button class="quick-btn" data-template="${action.template}">${action.icon} ${action.label}</button>`;
            });
            html += `</div>`;
        }

        html += `</div>`;
        messageDiv.innerHTML = html;

        this.chatMessages.appendChild(messageDiv);
        this.chatMessages.scrollTop = this.chatMessages.scrollHeight;

        // Rebind quick actions
        messageDiv.querySelectorAll('.quick-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const template = e.target.dataset.template;
                if (template) {
                    this.applyTemplate(template);
                }
            });
        });
    }

    /**
     * Process AI response (simplified local logic)
     */
    processAIResponse(text) {
        // Analyze request using templates
        const analysis = AIResponses.analyzeRequest(text);

        // Show thinking animation
        const thinkingDiv = document.createElement('div');
        thinkingDiv.className = 'message assistant';
        thinkingDiv.innerHTML = `
            <div class="message-avatar">🤖</div>
            <div class="message-content">
                <p class="loading">Думаю...</p>
            </div>
        `;
        this.chatMessages.appendChild(thinkingDiv);

        // Simulate delay
        setTimeout(() => {
            thinkingDiv.remove();

            if (analysis.template) {
                this.applyTemplate(analysis.template);
                this.addChatMessage('assistant', AIResponses.templateApplied(
                    ReportTemplates[analysis.template].name
                ));
            } else {
                this.addChatMessage('assistant', analysis.message, [
                    { template: 'sales', icon: '📈', label: 'Продажи' },
                    { template: 'osv', icon: '📋', label: 'ОСВ' },
                    { template: 'inventory', icon: '📦', label: 'Остатки' }
                ]);
            }
        }, 500);
    }

    /**
     * Apply template to current report
     */
    applyTemplate(templateName) {
        const template = ReportTemplates[templateName];
        if (!template) return;

        // Copy template to current report
        this.currentReport = {
            name: template.name,
            description: template.description,
            dataSource: template.dataSource,
            query: template.query,
            fields: [...template.fields],
            groupings: [...template.groupings],
            parameters: [...template.parameters]
        };

        // Update UI
        this.updateEditorUI();
        this.updatePreview();
    }

    /**
     * Update editor UI from current report
     */
    updateEditorUI() {
        this.reportName.value = this.currentReport.name;
        this.reportDesc.value = this.currentReport.description;
        this.dataSource.value = this.currentReport.dataSource;
        this.queryText.value = this.currentReport.query;

        this.renderFields();
        this.renderGroupings();
        this.renderParams();
    }

    /**
     * Render fields list
     */
    renderFields() {
        this.fieldsList.innerHTML = '';

        this.currentReport.fields.forEach((field, index) => {
            const typeInfo = TypeMappings[field.type] || { icon: '📄', color: '#666' };

            const fieldDiv = document.createElement('div');
            fieldDiv.className = 'field-item';
            fieldDiv.innerHTML = `
                <div class="field-icon" style="color: ${typeInfo.color}">${typeInfo.icon}</div>
                <div class="field-info">
                    <div class="field-name">${this.escapeHtml(field.name)}</div>
                    <div class="field-type">${this.escapeHtml(field.type)}</div>
                </div>
                ${field.isResource ? '<span class="field-badge">Ресурс</span>' : ''}
                <div class="field-actions">
                    <button class="btn-icon" data-action="delete" data-index="${index}" title="Удалить">🗑️</button>
                </div>
            `;

            this.fieldsList.appendChild(fieldDiv);
        });

        // Bind delete handlers
        this.fieldsList.querySelectorAll('[data-action="delete"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(e.currentTarget.dataset.index);
                this.deleteField(index);
            });
        });
    }

    /**
     * Render groupings list
     */
    renderGroupings() {
        this.groupingsList.innerHTML = '';

        this.currentReport.groupings.forEach((group, index) => {
            const groupDiv = document.createElement('div');
            groupDiv.className = 'grouping-item';
            groupDiv.innerHTML = `
                <div class="field-icon">📁</div>
                <div class="field-info">
                    <div class="field-name">${this.escapeHtml(group.field)}</div>
                    <div class="field-type">Группировка</div>
                </div>
                <div class="field-actions">
                    <button class="btn-icon" data-action="delete-grouping" data-index="${index}" title="Удалить">🗑️</button>
                </div>
            `;

            this.groupingsList.appendChild(groupDiv);
        });

        // Bind delete handlers
        this.groupingsList.querySelectorAll('[data-action="delete-grouping"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(e.currentTarget.dataset.index);
                this.currentReport.groupings.splice(index, 1);
                this.renderGroupings();
                this.updatePreview();
            });
        });
    }

    /**
     * Render parameters list
     */
    renderParams() {
        this.paramsList.innerHTML = '';

        this.currentReport.parameters.forEach((param, index) => {
            const typeInfo = TypeMappings[param.type] || { icon: '⚙️', color: '#666' };

            const paramDiv = document.createElement('div');
            paramDiv.className = 'param-item';
            paramDiv.innerHTML = `
                <div class="field-icon" style="color: ${typeInfo.color}">${typeInfo.icon}</div>
                <div class="field-info">
                    <div class="field-name">${this.escapeHtml(param.name)}</div>
                    <div class="field-type">${this.escapeHtml(param.title)}</div>
                </div>
                <div class="field-actions">
                    <button class="btn-icon" data-action="delete-param" data-index="${index}" title="Удалить">🗑️</button>
                </div>
            `;

            this.paramsList.appendChild(paramDiv);
        });

        // Bind delete handlers
        this.paramsList.querySelectorAll('[data-action="delete-param"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(e.currentTarget.dataset.index);
                this.currentReport.parameters.splice(index, 1);
                this.renderParams();
                this.updatePreview();
            });
        });
    }

    /**
     * Show add field modal
     */
    showAddFieldModal() {
        this.fieldNameInput.value = '';
        this.fieldTitleInput.value = '';
        this.fieldTypeSelect.value = 'Строка';
        this.fieldIsResource.checked = false;
        this.openModal(this.addFieldModal);
    }

    /**
     * Confirm add field
     */
    confirmAddField() {
        const name = this.fieldNameInput.value.trim();
        const title = this.fieldTitleInput.value.trim() || name;
        const type = this.fieldTypeSelect.value;
        const isResource = this.fieldIsResource.checked;

        if (!name) {
            alert('Введите имя поля');
            return;
        }

        this.currentReport.fields.push({ name, title, type, isResource });
        this.renderFields();
        this.updatePreview();
        this.closeModal(this.addFieldModal);

        // Chat feedback
        this.addChatMessage('assistant', AIResponses.fieldAdded(name));
    }

    /**
     * Delete field
     */
    deleteField(index) {
        this.currentReport.fields.splice(index, 1);
        this.renderFields();
        this.updatePreview();
    }

    /**
     * Show add grouping prompt
     */
    showAddGroupingPrompt() {
        const availableFields = this.currentReport.fields.map(f => f.name);

        if (availableFields.length === 0) {
            alert('Сначала добавьте поля в отчет');
            return;
        }

        const fieldName = prompt(
            `Выберите поле для группировки:\n${availableFields.join('\n')}`,
            availableFields[0]
        );

        if (fieldName && availableFields.includes(fieldName)) {
            this.currentReport.groupings.push({ field: fieldName, type: 'group' });
            this.renderGroupings();
            this.updatePreview();
        }
    }

    /**
     * Show add parameter prompt
     */
    showAddParamPrompt() {
        const name = prompt('Имя параметра (например: НачалоПериода):');
        if (!name) return;

        const title = prompt('Заголовок параметра:', name);
        const type = prompt('Тип (Строка, Число, Дата, Булево):', 'Дата');

        this.currentReport.parameters.push({
            name: name.trim(),
            title: title || name,
            type: type || 'Строка'
        });

        this.renderParams();
        this.updatePreview();
    }

    /**
     * Update preview panel
     */
    updatePreview() {
        if (this.currentReport.fields.length === 0) {
            this.previewContent.innerHTML = `
                <div class="preview-placeholder">
                    <div class="preview-icon">📊</div>
                    <p>Добавьте поля для предпросмотра отчета</p>
                </div>
            `;
            return;
        }

        // Generate preview table
        let html = '<table class="preview-table">';
        html += '<thead><tr>';
        this.currentReport.fields.forEach(field => {
            html += `<th>${this.escapeHtml(field.title)}</th>`;
        });
        html += '</tr></thead>';

        // Generate sample data rows
        html += '<tbody>';
        for (let i = 0; i < 5; i++) {
            html += '<tr>';
            this.currentReport.fields.forEach(field => {
                html += `<td>${this.generateSampleData(field.type, i)}</td>`;
            });
            html += '</tr>';
        }

        // Add totals row for resources
        const resources = this.currentReport.fields.filter(f => f.isResource);
        if (resources.length > 0) {
            html += '<tr style="font-weight: bold; background: rgba(99, 102, 241, 0.1);">';
            this.currentReport.fields.forEach(field => {
                if (field.isResource) {
                    html += `<td>Σ ${this.generateSampleData(field.type, 999)}</td>`;
                } else {
                    html += '<td>Итого:</td>';
                }
            });
            html += '</tr>';
        }

        html += '</tbody></table>';

        this.previewContent.innerHTML = html;
    }

    /**
     * Generate sample data for preview
     */
    generateSampleData(type, seed) {
        const names = ['ООО "Альфа"', 'ИП Иванов', 'АО "Бета"', 'ООО "Гамма"', 'ЗАО "Дельта"'];
        const products = ['Молоко', 'Хлеб', 'Масло', 'Сыр', 'Мясо'];

        switch (type) {
            case 'Число':
                return (Math.random() * 10000 + 100).toFixed(2);
            case 'Дата':
                const date = new Date();
                date.setDate(date.getDate() - seed);
                return date.toLocaleDateString('ru-RU');
            case 'Булево':
                return seed % 2 === 0 ? 'Да' : 'Нет';
            case 'СправочникСсылка':
                return names[seed % names.length] || products[seed % products.length];
            case 'ДокументСсылка':
                return `Документ №${(seed + 1) * 123}`;
            default:
                return `Значение ${seed + 1}`;
        }
    }

    /**
     * Show export modal
     */
    showExportModal() {
        // Generate XML
        const xml = this.generator.generateDCS(this.currentReport);
        this.xmlPreview.textContent = xml;
        this.exportFilename.value = `${this.currentReport.name || 'report'}_schema.xml`;

        this.openModal(this.exportModal);
    }

    /**
     * Copy XML to clipboard
     */
    async copyXmlToClipboard() {
        const xml = this.xmlPreview.textContent;

        try {
            await navigator.clipboard.writeText(xml);
            this.btnCopyXml.textContent = '✓ Скопировано!';
            setTimeout(() => {
                this.btnCopyXml.textContent = '📋 Копировать';
            }, 2000);
        } catch (err) {
            alert('Не удалось скопировать. Выделите текст вручную.');
        }
    }

    /**
     * Download XML file
     */
    downloadXml() {
        const xml = this.xmlPreview.textContent;
        const filename = this.exportFilename.value || 'report_schema.xml';

        const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        this.closeModal(this.exportModal);
        this.addChatMessage('assistant', AIResponses.exportReady);
    }

    /**
     * Clear chat
     */
    clearChat() {
        this.chatMessages.innerHTML = `
            <div class="message assistant">
                <div class="message-avatar">🤖</div>
                <div class="message-content">
                    <p>${AIResponses.greeting}</p>
                    <div class="quick-actions">
                        <button class="quick-btn" data-template="sales">📈 Отчет по продажам</button>
                        <button class="quick-btn" data-template="balance">📊 Баланс</button>
                        <button class="quick-btn" data-template="osv">📋 ОСВ</button>
                    </div>
                </div>
            </div>
        `;

        // Rebind quick actions
        this.chatMessages.querySelectorAll('.quick-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const template = e.target.dataset.template;
                if (template) {
                    this.applyTemplate(template);
                }
            });
        });
    }

    /**
     * Open modal
     */
    openModal(modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    /**
     * Close modal
     */
    closeModal(modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }

    /**
     * Escape HTML special characters
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Check if backend server is running
     */
    async checkServerStatus() {
        try {
            const response = await fetch(`${this.API_URL}/api/health`);
            if (response.ok) {
                this.serverOnline = true;
                this.btnExportErf.disabled = false;
                this.btnExportErf.title = 'Скачать готовый файл отчета';
                console.log('✅ Backend server is online');
            }
        } catch (error) {
            this.serverOnline = false;
            this.btnExportErf.disabled = true;
            this.btnExportErf.title = 'Сервер не запущен. Запустите: cd server && npm start';
            this.btnExportErf.textContent = '⚠️ .erf (сервер не запущен)';
            console.warn('⚠️ Backend server is offline. Run: cd server && npm start');
        }
    }

    /**
     * Download .erf file from server
     */
    async downloadErf() {
        if (!this.serverOnline) {
            alert('Сервер не запущен!\n\nДля генерации .erf файлов необходимо запустить сервер:\n\n1. Откройте терминал\n2. cd server\n3. npm install\n4. npm start');
            return;
        }

        // Show loading state
        const originalText = this.btnExportErf.textContent;
        this.btnExportErf.textContent = '⏳ Генерация...';
        this.btnExportErf.disabled = true;

        try {
            const response = await fetch(`${this.API_URL}/api/generate-erf`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(this.currentReport)
            });

            if (!response.ok) {
                throw new Error('Server error');
            }

            // Get blob and download
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const filename = `${this.currentReport.name || 'Report'}.erf`;

            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            // Success message
            this.addChatMessage('assistant', `✅ Файл "${filename}" успешно сгенерирован! Откройте его в 1С:Предприятие.`);

        } catch (error) {
            console.error('ERF generation error:', error);
            alert('Ошибка генерации .erf файла. Проверьте что сервер запущен.');
        } finally {
            this.btnExportErf.textContent = originalText;
            this.btnExportErf.disabled = false;
        }
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new ReportApp();
});
