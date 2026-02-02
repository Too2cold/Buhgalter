/**
 * Report Builder - Creates report components for 1C
 * Generates module code, DCS schema, and other components
 */

class ReportBuilder {
    constructor(reportData) {
        this.data = reportData || {};
        this.name = this.sanitizeName(reportData.name || 'Report');
    }

    /**
     * Sanitize name for 1C identifier
     */
    sanitizeName(name) {
        return name.replace(/[^a-zA-Zа-яА-ЯёЁ0-9_]/g, '');
    }

    /**
     * Build all report components
     */
    buildReportComponents() {
        return {
            name: this.name,
            description: this.data.description || '',
            module: this.generateModule(),
            dcsXml: this.generateDCSXml()
        };
    }

    /**
     * Generate report module code
     */
    generateModule() {
        return `#Область ПрограммныйИнтерфейс

// Возвращает сведения о внешней обработке
Функция СведенияОВнешнейОбработке() Экспорт
    
    Сведения = Новый Структура;
    Сведения.Вставить("Вид", "Отчет");
    Сведения.Вставить("Назначение", Новый Массив);
    Сведения.Вставить("Наименование", "${this.name}");
    Сведения.Вставить("Версия", "1.0");
    Сведения.Вставить("БезопасныйРежим", Истина);
    Сведения.Вставить("Информация", "${this.data.description || ''}");
    
    Команды = Новый ТаблицаЗначений;
    Команды.Колонки.Добавить("Идентификатор");
    Команды.Колонки.Добавить("Представление");
    Команды.Колонки.Добавить("Использование");
    
    СтрокаКоманды = Команды.Добавить();
    СтрокаКоманды.Идентификатор = "ОткрытьОтчет";
    СтрокаКоманды.Представление = "${this.name}";
    СтрокаКоманды.Использование = "СхемаКомпоновкиДанных";
    
    Сведения.Вставить("Команды", Команды);
    
    Возврат Сведения;
    
КонецФункции

#КонецОбласти
`;
    }

    /**
     * Generate DCS XML schema
     */
    generateDCSXml() {
        const fields = this.data.fields || [];
        const params = this.data.parameters || [];
        const query = this.escapeXml(this.data.query || 'ВЫБРАТЬ 1 КАК Поле1');

        let xml = `<?xml version="1.0" encoding="UTF-8"?>
<DataCompositionSchema xmlns="http://v8.1c.ru/8.1/data-composition-system/schema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
    <dataSource>
        <name>ИсточникДанных1</name>
        <dataSourceType>Local</dataSourceType>
    </dataSource>
    <dataSet xsi:type="DataSetQuery">
        <name>НаборДанных1</name>
`;

        // Fields
        for (const field of fields) {
            xml += `        <field xsi:type="DataSetFieldField">
            <dataPath>${this.escapeXml(field.name)}</dataPath>
            <field>${this.escapeXml(field.name)}</field>
        </field>
`;
        }

        xml += `        <dataSource>ИсточникДанных1</dataSource>
        <query>${query}</query>
    </dataSet>
`;

        // Total fields (resources)
        const resources = fields.filter(f => f.isResource);
        for (const field of resources) {
            xml += `    <totalField>
        <dataPath>${this.escapeXml(field.name)}</dataPath>
        <expression>Сумма(${this.escapeXml(field.name)})</expression>
    </totalField>
`;
        }

        // Parameters
        for (const param of params) {
            xml += `    <parameter>
        <name>${this.escapeXml(param.name)}</name>
        <useRestriction>false</useRestriction>
    </parameter>
`;
        }

        xml += `</DataCompositionSchema>`;

        return xml;
    }

    /**
     * Escape XML special characters
     */
    escapeXml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }
}

module.exports = ReportBuilder;
