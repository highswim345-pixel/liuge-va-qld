/**
 * 主应用逻辑
 */
class App {
    constructor() {
        this.currentPrice = null;
        this.init();
    }

    /**
     * 初始化应用
     */
    async init() {
        // 加载保存的数据
        this.loadData();

        // 设置事件监听器
        this.setupEventListeners();

        // 初始化图表
        chartManager.initCandlestickChart();
        chartManager.initHistoryChart();

        // 获取实时价格
        await this.updatePrice();

        // 更新K线图
        await chartManager.updateCandlestickChart('5D');

        // 更新界面
        this.updateUI();

        // 设置自动更新价格（每30秒）
        setInterval(() => {
            this.updatePrice();
        }, 30000);
    }

    /**
     * 加载保存的数据
     */
    loadData() {
        const plan = storage.getPlan();
        const records = storage.getRecords();

        if (plan) {
            vaEngine.setPlan(plan);
            document.getElementById('monthlyTarget').value = plan.monthlyTarget || 300;
            document.getElementById('investmentDay').value = plan.investmentDay || 1;
        }

        if (records) {
            vaEngine.setRecords(records);
        }
    }

    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        // 保存计划
        document.getElementById('savePlanBtn').addEventListener('click', () => {
            this.savePlan();
        });

        // 添加投资记录
        document.getElementById('addInvestmentBtn').addEventListener('click', () => {
            this.addInvestment();
        });

        // 使用当前价格
        document.getElementById('useCurrentPrice').addEventListener('click', () => {
            if (this.currentPrice) {
                document.getElementById('investPrice').value = this.currentPrice.price.toFixed(2);
            }
        });

        // 导出数据
        document.getElementById('exportBtn').addEventListener('click', () => {
            this.exportData();
        });

        // 清空记录
        document.getElementById('clearBtn').addEventListener('click', () => {
            this.confirmClearRecords();
        });

        // K线图周期切换
        document.querySelectorAll('.chart-controls .btn-small').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.chart-controls .btn-small').forEach(b => {
                    b.classList.remove('active');
                });
                e.target.classList.add('active');

                const period = e.target.getAttribute('data-period');
                chartManager.updateCandlestickChart(period);
            });
        });

        // 确认对话框
        document.getElementById('confirmNo').addEventListener('click', () => {
            this.hideConfirmDialog();
        });

        // 手动更新价格
        document.getElementById('updatePriceBtn').addEventListener('click', () => {
            this.showUpdatePriceDialog();
        });

        document.getElementById('confirmUpdatePrice').addEventListener('click', () => {
            this.updateManualPrice();
        });

        document.getElementById('cancelUpdatePrice').addEventListener('click', () => {
            this.hideUpdatePriceDialog();
        });

        // 设置今天为默认投资日期
        document.getElementById('investDate').valueAsDate = new Date();
    }

    /**
     * 更新QLD实时价格
     */
    async updatePrice() {
        try {
            this.currentPrice = await qldAPI.getCurrentPrice();

            const priceElement = document.getElementById('currentPrice');
            const changeElement = document.getElementById('priceChange');

            priceElement.textContent = '$' + this.currentPrice.price.toFixed(2);

            const changeText = this.currentPrice.change >= 0 ? '+' : '';
            changeElement.textContent = `${changeText}${this.currentPrice.change.toFixed(2)}%`;
            changeElement.className = 'change ' + (this.currentPrice.change >= 0 ? 'positive' : 'negative');

            // 更新UI
            this.updateUI();
        } catch (error) {
            console.error('更新价格失败:', error);
        }
    }

    /**
     * 保存投资计划
     */
    savePlan() {
        const monthlyTarget = parseFloat(document.getElementById('monthlyTarget').value);
        const investmentDay = parseInt(document.getElementById('investmentDay').value);

        if (!monthlyTarget || monthlyTarget <= 0) {
            alert('请输入有效的月度目标投资额');
            return;
        }

        if (!investmentDay || investmentDay < 1 || investmentDay > 28) {
            alert('请输入有效的投资日（1-28）');
            return;
        }

        const plan = {
            monthlyTarget: monthlyTarget,
            investmentDay: investmentDay,
            updatedAt: new Date().toISOString()
        };

        storage.savePlan(plan);
        vaEngine.setPlan(plan);

        alert('计划保存成功！');
        this.updateUI();
    }

    /**
     * 添加投资记录
     */
    addInvestment() {
        const date = document.getElementById('investDate').value;
        const amount = parseFloat(document.getElementById('investAmount').value);
        const price = parseFloat(document.getElementById('investPrice').value);

        if (!date) {
            alert('请选择投资日期');
            return;
        }

        if (!amount || amount <= 0) {
            alert('请输入有效的投资金额');
            return;
        }

        if (!price || price <= 0) {
            alert('请输入有效的购买价格');
            return;
        }

        const shares = amount / price;

        const record = {
            date: date,
            amount: amount,
            price: price,
            shares: shares
        };

        const records = storage.addRecord(record);
        vaEngine.setRecords(records);

        // 清空表单
        document.getElementById('investAmount').value = '';
        document.getElementById('investPrice').value = '';
        document.getElementById('investDate').valueAsDate = new Date();

        alert('投资记录添加成功！');
        this.updateUI();
    }

    /**
     * 删除投资记录
     */
    deleteRecord(id) {
        this.showConfirmDialog(
            '确定要删除这条投资记录吗？此操作不可恢复。',
            () => {
                const records = storage.deleteRecord(id);
                vaEngine.setRecords(records);
                this.updateUI();
                this.hideConfirmDialog();
            }
        );
    }

    /**
     * 确认清空所有记录
     */
    confirmClearRecords() {
        this.showConfirmDialog(
            '确定要清空所有投资记录吗？此操作不可恢复。',
            () => {
                storage.clearRecords();
                vaEngine.setRecords([]);
                this.updateUI();
                this.hideConfirmDialog();
            }
        );
    }

    /**
     * 显示确认对话框
     */
    showConfirmDialog(message, onConfirm) {
        document.getElementById('confirmMessage').textContent = message;
        document.getElementById('confirmDialog').classList.remove('hidden');

        const yesBtn = document.getElementById('confirmYes');
        const newYesBtn = yesBtn.cloneNode(true);
        yesBtn.parentNode.replaceChild(newYesBtn, yesBtn);

        newYesBtn.addEventListener('click', onConfirm);
    }

    /**
     * 隐藏确认对话框
     */
    hideConfirmDialog() {
        document.getElementById('confirmDialog').classList.add('hidden');
    }

    /**
     * 显示更新价格对话框
     */
    showUpdatePriceDialog() {
        const currentManualPrice = qldAPI.getManualPrice();
        const input = document.getElementById('manualPrice');

        if (currentManualPrice) {
            input.value = currentManualPrice.toFixed(2);
        } else {
            input.value = '';
        }

        document.getElementById('updatePriceDialog').classList.remove('hidden');
        setTimeout(() => input.focus(), 100);
    }

    /**
     * 隐藏更新价格对话框
     */
    hideUpdatePriceDialog() {
        document.getElementById('updatePriceDialog').classList.add('hidden');
    }

    /**
     * 更新手动价格
     */
    updateManualPrice() {
        const priceInput = document.getElementById('manualPrice');
        const price = parseFloat(priceInput.value);

        if (!price || price <= 0) {
            alert('请输入有效的价格');
            return;
        }

        qldAPI.setManualPrice(price);
        this.hideUpdatePriceDialog();

        // 立即更新显示
        this.updatePrice();
        alert('价格已更新！');
    }

    /**
     * 更新界面
     */
    updateUI() {
        if (!this.currentPrice) return;

        // 更新持仓统计
        const portfolio = vaEngine.calculatePortfolio(this.currentPrice.price);
        this.updatePortfolioStats(portfolio);

        // 更新投资建议
        this.updateRecommendation();

        // 更新投资记录表格
        this.updateRecordsTable();

        // 更新图表
        const recordsWithStats = vaEngine.calculateRecordsWithStats(this.currentPrice.price);
        chartManager.updateHistoryChart(recordsWithStats);
    }

    /**
     * 更新持仓统计
     */
    updatePortfolioStats(portfolio) {
        document.getElementById('totalInvested').textContent = '$' + portfolio.totalInvested.toFixed(2);

        const currentValueEl = document.getElementById('currentValue');
        currentValueEl.textContent = '$' + portfolio.currentValue.toFixed(2);

        const totalProfitEl = document.getElementById('totalProfit');
        totalProfitEl.textContent = '$' + portfolio.totalProfit.toFixed(2);
        totalProfitEl.className = 'stat-value ' + (portfolio.totalProfit >= 0 ? 'positive' : 'negative');

        const profitRateEl = document.getElementById('profitRate');
        profitRateEl.textContent = portfolio.profitRate.toFixed(2) + '%';
        profitRateEl.className = 'stat-value ' + (portfolio.profitRate >= 0 ? 'positive' : 'negative');

        document.getElementById('totalShares').textContent = portfolio.totalShares.toFixed(2);
        document.getElementById('investmentCount').textContent = portfolio.investmentCount;
    }

    /**
     * 更新投资建议
     */
    updateRecommendation() {
        const recommendation = vaEngine.calculateNextInvestment(this.currentPrice.price);
        const container = document.getElementById('recommendationContent');

        if (!recommendation) {
            container.innerHTML = '<div class="recommendation-empty">请先设置投资计划</div>';
            return;
        }

        const action = recommendation.shouldSell ? '建议卖出' : '建议投资';
        const actionClass = recommendation.shouldSell ? 'negative' : 'positive';

        container.innerHTML = `
            <div class="recommendation-active">
                <div class="recommendation-amount ${actionClass}">
                    ${action}: $${recommendation.absoluteAmount.toFixed(2)}
                </div>
                <div class="recommendation-details">
                    <p><strong>目标价值:</strong> $${recommendation.targetValue.toFixed(2)}</p>
                    <p><strong>当前市值:</strong> $${recommendation.currentValue.toFixed(2)}</p>
                    <p><strong>购买份额:</strong> ${recommendation.shares.toFixed(2)} 股</p>
                    <p><strong>已投资月数:</strong> ${recommendation.monthsInvested} 个月</p>
                    <p style="margin-top: 10px; font-style: italic;">${recommendation.reason}</p>
                </div>
                ${recommendation.nextInvestmentDate ? `
                    <div class="next-investment-date">
                        下次投资日期: ${recommendation.nextInvestmentDate}
                    </div>
                ` : ''}
            </div>
        `;
    }

    /**
     * 更新投资记录表格
     */
    updateRecordsTable() {
        const tbody = document.getElementById('recordsBody');
        const records = storage.getRecords();

        if (records.length === 0) {
            tbody.innerHTML = '<tr class="empty-row"><td colspan="8">暂无投资记录</td></tr>';
            return;
        }

        const recordsWithStats = vaEngine.calculateRecordsWithStats(this.currentPrice.price);

        tbody.innerHTML = recordsWithStats.reverse().map(record => `
            <tr>
                <td>${record.date}</td>
                <td>$${record.price.toFixed(2)}</td>
                <td>$${record.amount.toFixed(2)}</td>
                <td>${record.shares.toFixed(2)}</td>
                <td>${record.cumulativeShares.toFixed(2)}</td>
                <td>$${record.cumulativeInvested.toFixed(2)}</td>
                <td>$${record.currentValueNow.toFixed(2)}</td>
                <td>
                    <button class="delete-btn" onclick="app.deleteRecord(${record.id})">删除</button>
                </td>
            </tr>
        `).join('');
    }

    /**
     * 导出数据为CSV
     */
    exportData() {
        const data = storage.exportData();

        if (!data.records || data.records.length === 0) {
            alert('没有可导出的数据');
            return;
        }

        const headers = ['日期', '价格', '投资金额', '购买份额'];
        const csvContent = [
            headers.join(','),
            ...data.records.map(r => [
                r.date,
                r.price.toFixed(2),
                r.amount.toFixed(2),
                r.shares.toFixed(2)
            ].join(','))
        ].join('\n');

        const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);

        link.setAttribute('href', url);
        link.setAttribute('download', `刘哥VA定投记录_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
}

// 初始化应用
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new App();
});
