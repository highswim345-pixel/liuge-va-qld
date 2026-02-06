/**
 * 本地存储管理器 - 使用localStorage保存用户数据
 */
class StorageManager {
    constructor() {
        this.KEYS = {
            PLAN: 'qld_investment_plan',
            RECORDS: 'qld_investment_records',
            SETTINGS: 'qld_settings'
        };
    }

    /**
     * 保存投资计划
     */
    savePlan(plan) {
        localStorage.setItem(this.KEYS.PLAN, JSON.stringify(plan));
    }

    /**
     * 获取投资计划
     */
    getPlan() {
        const data = localStorage.getItem(this.KEYS.PLAN);
        return data ? JSON.parse(data) : null;
    }

    /**
     * 保存投资记录
     */
    saveRecords(records) {
        localStorage.setItem(this.KEYS.RECORDS, JSON.stringify(records));
    }

    /**
     * 获取投资记录
     */
    getRecords() {
        const data = localStorage.getItem(this.KEYS.RECORDS);
        return data ? JSON.parse(data) : [];
    }

    /**
     * 添加单条投资记录
     */
    addRecord(record) {
        const records = this.getRecords();
        records.push({
            ...record,
            id: Date.now(),
            timestamp: new Date().toISOString()
        });

        // 按日期排序
        records.sort((a, b) => new Date(a.date) - new Date(b.date));

        this.saveRecords(records);
        return records;
    }

    /**
     * 删除投资记录
     */
    deleteRecord(id) {
        const records = this.getRecords();
        const filtered = records.filter(r => r.id !== id);
        this.saveRecords(filtered);
        return filtered;
    }

    /**
     * 清空所有投资记录
     */
    clearRecords() {
        this.saveRecords([]);
    }

    /**
     * 保存设置
     */
    saveSettings(settings) {
        localStorage.setItem(this.KEYS.SETTINGS, JSON.stringify(settings));
    }

    /**
     * 获取设置
     */
    getSettings() {
        const data = localStorage.getItem(this.KEYS.SETTINGS);
        return data ? JSON.parse(data) : {
            theme: 'light',
            currency: 'USD',
            notifications: true
        };
    }

    /**
     * 导出所有数据
     */
    exportData() {
        return {
            plan: this.getPlan(),
            records: this.getRecords(),
            settings: this.getSettings(),
            exportDate: new Date().toISOString()
        };
    }

    /**
     * 导入数据
     */
    importData(data) {
        if (data.plan) this.savePlan(data.plan);
        if (data.records) this.saveRecords(data.records);
        if (data.settings) this.saveSettings(data.settings);
    }
}

const storage = new StorageManager();
