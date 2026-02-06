/**
 * VA策略计算引擎
 */
class VAEngine {
    constructor() {
        this.plan = null;
        this.records = [];
    }

    /**
     * 设置投资计划
     */
    setPlan(plan) {
        this.plan = plan;
    }

    /**
     * 设置投资记录
     */
    setRecords(records) {
        this.records = records.sort((a, b) => new Date(a.date) - new Date(b.date));
    }

    /**
     * 计算当前持仓统计
     */
    calculatePortfolio(currentPrice) {
        if (this.records.length === 0) {
            return {
                totalInvested: 0,
                totalShares: 0,
                currentValue: 0,
                totalProfit: 0,
                profitRate: 0,
                investmentCount: 0
            };
        }

        let totalInvested = 0;
        let totalShares = 0;

        this.records.forEach(record => {
            totalInvested += record.amount;
            totalShares += record.shares;
        });

        const currentValue = totalShares * currentPrice;
        const totalProfit = currentValue - totalInvested;
        const profitRate = totalInvested > 0 ? (totalProfit / totalInvested) * 100 : 0;

        return {
            totalInvested: parseFloat(totalInvested.toFixed(2)),
            totalShares: parseFloat(totalShares.toFixed(2)),
            currentValue: parseFloat(currentValue.toFixed(2)),
            totalProfit: parseFloat(totalProfit.toFixed(2)),
            profitRate: parseFloat(profitRate.toFixed(2)),
            investmentCount: this.records.length
        };
    }

    /**
     * 计算下次投资建议（VA策略核心）
     */
    calculateNextInvestment(currentPrice) {
        if (!this.plan || !this.plan.monthlyTarget) {
            return null;
        }

        const portfolio = this.calculatePortfolio(currentPrice);

        // 计算已投资的月数
        const monthsInvested = this.calculateMonthsInvested();

        // 计算目标价值：目标月投资额 × (已投资月数 + 1)
        const targetValue = this.plan.monthlyTarget * (monthsInvested + 1);

        // 当前市值
        const currentValue = portfolio.currentValue;

        // VA策略：下次应投资额 = 目标价值 - 当前市值
        let recommendedAmount = targetValue - currentValue;

        // 确保不为负数（如果市值超过目标，建议为0或卖出）
        const shouldSell = recommendedAmount < 0;
        const absoluteAmount = Math.abs(recommendedAmount);

        // 计算下次投资日期
        const nextInvestmentDate = this.calculateNextInvestmentDate();

        return {
            recommendedAmount: parseFloat(recommendedAmount.toFixed(2)),
            absoluteAmount: parseFloat(absoluteAmount.toFixed(2)),
            shouldSell: shouldSell,
            targetValue: parseFloat(targetValue.toFixed(2)),
            currentValue: parseFloat(currentValue.toFixed(2)),
            monthsInvested: monthsInvested,
            nextInvestmentDate: nextInvestmentDate,
            shares: parseFloat((absoluteAmount / currentPrice).toFixed(2)),
            reason: this.generateRecommendationReason(targetValue, currentValue, recommendedAmount)
        };
    }

    /**
     * 计算已投资的月数
     */
    calculateMonthsInvested() {
        if (this.records.length === 0) return 0;

        const firstInvestmentDate = new Date(this.records[0].date);
        const now = new Date();

        const monthsDiff = (now.getFullYear() - firstInvestmentDate.getFullYear()) * 12 +
            (now.getMonth() - firstInvestmentDate.getMonth());

        return monthsDiff;
    }

    /**
     * 计算下次投资日期
     */
    calculateNextInvestmentDate() {
        if (!this.plan || !this.plan.investmentDay) return null;

        const today = new Date();
        const currentMonth = today.getMonth();
        const currentYear = today.getFullYear();
        const targetDay = this.plan.investmentDay;

        // 本月的投资日
        let nextDate = new Date(currentYear, currentMonth, targetDay);

        // 如果本月的投资日已过，计算下个月
        if (nextDate <= today) {
            nextDate = new Date(currentYear, currentMonth + 1, targetDay);
        }

        return nextDate.toISOString().split('T')[0];
    }

    /**
     * 生成投资建议原因说明
     */
    generateRecommendationReason(targetValue, currentValue, recommendedAmount) {
        const diff = targetValue - currentValue;
        const percentage = currentValue > 0 ? (diff / currentValue) * 100 : 0;

        if (recommendedAmount > 0) {
            if (percentage > 20) {
                return `当前市值低于目标值${percentage.toFixed(1)}%，建议加大投资以追上目标路径`;
            } else if (percentage > 10) {
                return `当前市值略低于目标值，建议按VA策略投资以保持目标路径`;
            } else {
                return `当前市值接近目标值，建议小额投资以维持策略`;
            }
        } else if (recommendedAmount < 0) {
            if (Math.abs(percentage) > 20) {
                return `当前市值大幅超过目标值${Math.abs(percentage).toFixed(1)}%，建议暂停投资或卖出部分份额`;
            } else {
                return `当前市值超过目标值，建议暂停投资`;
            }
        } else {
            return `当前市值恰好等于目标值，策略执行完美！`;
        }
    }

    /**
     * 计算投资记录的完整统计（包括每次投资后的状态）
     */
    calculateRecordsWithStats(currentPrice) {
        if (this.records.length === 0) return [];

        let cumulativeInvested = 0;
        let cumulativeShares = 0;

        return this.records.map((record, index) => {
            cumulativeInvested += record.amount;
            cumulativeShares += record.shares;

            const valueAtTime = cumulativeShares * record.price;
            const currentValueNow = cumulativeShares * currentPrice;
            const profitAtTime = valueAtTime - cumulativeInvested;
            const profitNow = currentValueNow - cumulativeInvested;
            const profitRateNow = cumulativeInvested > 0 ? (profitNow / cumulativeInvested) * 100 : 0;

            return {
                ...record,
                cumulativeInvested: parseFloat(cumulativeInvested.toFixed(2)),
                cumulativeShares: parseFloat(cumulativeShares.toFixed(2)),
                valueAtTime: parseFloat(valueAtTime.toFixed(2)),
                currentValueNow: parseFloat(currentValueNow.toFixed(2)),
                profitAtTime: parseFloat(profitAtTime.toFixed(2)),
                profitNow: parseFloat(profitNow.toFixed(2)),
                profitRateNow: parseFloat(profitRateNow.toFixed(2))
            };
        });
    }

    /**
     * 比较VA策略与DCA策略（定期定额）
     */
    compareWithDCA(currentPrice) {
        if (this.records.length === 0 || !this.plan) return null;

        // VA策略结果
        const vaPortfolio = this.calculatePortfolio(currentPrice);

        // 计算DCA策略结果（每次都投资固定金额）
        const dcaAmount = this.plan.monthlyTarget;
        let dcaTotalInvested = 0;
        let dcaTotalShares = 0;

        this.records.forEach(record => {
            dcaTotalInvested += dcaAmount;
            dcaTotalShares += dcaAmount / record.price;
        });

        const dcaCurrentValue = dcaTotalShares * currentPrice;
        const dcaProfit = dcaCurrentValue - dcaTotalInvested;
        const dcaProfitRate = dcaTotalInvested > 0 ? (dcaProfit / dcaTotalInvested) * 100 : 0;

        return {
            va: vaPortfolio,
            dca: {
                totalInvested: parseFloat(dcaTotalInvested.toFixed(2)),
                totalShares: parseFloat(dcaTotalShares.toFixed(2)),
                currentValue: parseFloat(dcaCurrentValue.toFixed(2)),
                totalProfit: parseFloat(dcaProfit.toFixed(2)),
                profitRate: parseFloat(dcaProfitRate.toFixed(2))
            },
            advantage: {
                profitDiff: parseFloat((vaPortfolio.totalProfit - dcaProfit).toFixed(2)),
                profitRateDiff: parseFloat((vaPortfolio.profitRate - dcaProfitRate).toFixed(2))
            }
        };
    }
}

const vaEngine = new VAEngine();
