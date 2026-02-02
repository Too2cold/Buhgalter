/**
 * Report Generator for 1C:Enterprise 8.3
 * Генератор XML-схемы компоновки данных (СКД)
 * Минимальный формат - только данные, без настроек
 */

class ReportGenerator {
    constructor() {
        // Namespace константы
        this.ns = {
            schema: "http://v8.1c.ru/8.1/data-composition-system/schema",
            xsi: "http://www.w3.org/2001/XMLSchema-instance"
        };
    }

    /**
     * Generate minimal DCS XML that 1C can import
     * Минимальная схема: источник + набор данных + поля
     */
    generateDCS(reportData) {
        // Формируем XML вручную без лишних элементов
        let xml = `<?xml version="1.0" encoding="UTF-8"?>
<DataCompositionSchema xmlns="${this.ns.schema}" xmlns:xsi="${this.ns.xsi}">
\t<dataSource>
\t\t<name>ИсточникДанных1</name>
\t\t<dataSourceType>Local</dataSourceType>
\t</dataSource>
\t<dataSet xsi:type="DataSetQuery">
\t\t<name>НаборДанных1</name>
`;
        // Поля
        if (reportData.fields && reportData.fields.length > 0) {
            for (const field of reportData.fields) {
                xml += `\t\t<field xsi:type="DataSetFieldField">
\t\t\t<dataPath>${this.esc(field.name)}</dataPath>
\t\t\t<field>${this.esc(field.name)}</field>
\t\t</field>
`;
            }
        }

        // Источник и запрос
        xml += `\t\t<dataSource>ИсточникДанных1</dataSource>
\t\t<query>${this.esc(reportData.query || 'ВЫБРАТЬ 1 КАК Поле1')}</query>
\t</dataSet>
`;

        // Итоговые поля (ресурсы)
        const resources = (reportData.fields || []).filter(f => f.isResource);
        for (const field of resources) {
            xml += `\t<totalField>
\t\t<dataPath>${this.esc(field.name)}</dataPath>
\t\t<expression>Сумма(${this.esc(field.name)})</expression>
\t</totalField>
`;
        }

        // Параметры
        if (reportData.parameters && reportData.parameters.length > 0) {
            for (const param of reportData.parameters) {
                xml += `\t<parameter>
\t\t<name>${this.esc(param.name)}</name>
\t\t<useRestriction>false</useRestriction>
\t</parameter>
`;
            }
        }

        xml += `</DataCompositionSchema>`;

        return xml;
    }

    /**
     * Escape XML special chars
     */
    esc(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    /**
     * Generate module code
     */
    generateModuleCode(reportData) {
        return `Функция СведенияОВнешнейОбработке() Экспорт
    Сведения = Новый Структура;
    Сведения.Вставить("Вид", "Отчет");
    Сведения.Вставить("Наименование", "${reportData.name || 'Отчет'}");
    Сведения.Вставить("Версия", "1.0");
    Сведения.Вставить("БезопасныйРежим", Истина);
    Возврат Сведения;
КонецФункции`;
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = ReportGenerator;
}
