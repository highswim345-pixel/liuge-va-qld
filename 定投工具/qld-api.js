/**
 * QLD股票数据API客户端
 */
class QLDAPIClient {
    constructor() {
        this.symbol = 'QLD';
        // 使用Finnhub API
        this.finnhubToken = 'd62q31hr01qnpu8294g0d62q31hr01qnpu8294gg';
        this.finnhubBaseUrl = 'https://finnhub.io/api/v1';
        this.currentPrice = null;
        this.currentChange = null;
    }

    /**
     * 获取实时报价
     */
    async getCurrentPrice() {
        try {
            const url = `${this.finnhubBaseUrl}/quote?symbol=${this.symbol}&token=${this.finnhubToken}`;
            const response = await fetch(url);

            if (!response.ok) {
                throw new Error('无法获取股票数据');
            }

            const data = await response.json();

            // Finnhub返回的数据格式
            // c: 当前价格, pc: 前一交易日收盘价, d: 变化金额, dp: 变化百分比
            // h: 今日最高, l: 今日最低, o: 今日开盘

            this.currentPrice = data.c;
            const previousClose = data.pc;
            this.currentChange = data.dp; // 直接使用百分比

            return {
                price: parseFloat(data.c.toFixed(2)),
                change: parseFloat(data.dp.toFixed(2)),
                changeAmount: parseFloat(data.d.toFixed(2)),
                previousClose: parseFloat(data.pc.toFixed(2)),
                open: parseFloat(data.o.toFixed(2)),
                high: parseFloat(data.h.toFixed(2)),
                low: parseFloat(data.l.toFixed(2)),
                volume: 0, // Finnhub quote API不返回volume
                timestamp: data.t
            };
        } catch (error) {
            console.error('获取实时报价失败:', error);
            // 如果API失败，使用用户手动设置的价格
            const manualPrice = this.getManualPrice();
            if (manualPrice) {
                return {
                    price: manualPrice,
                    change: 0,
                    changeAmount: 0,
                    previousClose: manualPrice,
                    open: manualPrice,
                    high: manualPrice,
                    low: manualPrice,
                    volume: 0,
                    isMockData: true
                };
            }
            // 最后使用模拟数据
            return this.getMockPrice();
        }
    }

    /**
     * 获取历史K线数据
     * @param {string} period - 时间周期 (1D, 5D, 1M, 3M, 6M, 1Y)
     */
    async getHistoricalData(period = '5D') {
        try {
            const periodMap = {
                '1D': { days: 1, resolution: '5' },    // 5分钟K线
                '5D': { days: 5, resolution: '15' },   // 15分钟K线
                '1M': { days: 30, resolution: '60' },  // 1小时K线
                '3M': { days: 90, resolution: 'D' },   // 日K线
                '6M': { days: 180, resolution: 'D' },  // 日K线
                '1Y': { days: 365, resolution: 'D' }   // 日K线
            };

            const config = periodMap[period] || periodMap['5D'];
            const now = Math.floor(Date.now() / 1000);
            const from = now - (config.days * 24 * 60 * 60);

            const url = `${this.finnhubBaseUrl}/stock/candle?symbol=${this.symbol}&resolution=${config.resolution}&from=${from}&to=${now}&token=${this.finnhubToken}`;
            const response = await fetch(url);

            if (!response.ok) {
                throw new Error('无法获取历史数据');
            }

            const data = await response.json();

            // Finnhub返回的数据格式
            // t: 时间戳数组, o: 开盘价, h: 最高价, l: 最低价, c: 收盘价, v: 成交量

            if (data.s !== 'ok' || !data.t || data.t.length === 0) {
                throw new Error('无数据');
            }

            const candlestickData = data.t.map((timestamp, index) => ({
                time: timestamp,
                open: parseFloat(data.o[index].toFixed(2)),
                high: parseFloat(data.h[index].toFixed(2)),
                low: parseFloat(data.l[index].toFixed(2)),
                close: parseFloat(data.c[index].toFixed(2)),
                volume: data.v[index]
            })).filter(item => item.open && item.high && item.low && item.close);

            return candlestickData;
        } catch (error) {
            console.error('获取历史数据失败:', error);
            // 返回模拟数据
            return this.getMockHistoricalData(period);
        }
    }

    /**
     * 获取模拟实时价格（用于测试）
     * 注意：由于浏览器CORS限制，建议手动输入实际价格
     */
    getMockPrice() {
        // 从localStorage获取用户最后输入的价格
        const savedPrice = localStorage.getItem('qld_manual_price');
        const basePrice = savedPrice ? parseFloat(savedPrice) : 65.00; // 更新为当前QLD真实价格范围

        const randomChange = (Math.random() - 0.5) * 0.5; // 减小随机波动
        const price = basePrice + randomChange;
        const previousClose = basePrice;
        const change = ((price - previousClose) / previousClose) * 100;

        return {
            price: parseFloat(price.toFixed(2)),
            change: parseFloat(change.toFixed(2)),
            changeAmount: parseFloat((price - previousClose).toFixed(2)),
            previousClose: previousClose,
            open: basePrice,
            high: price + 0.5,
            low: price - 0.5,
            volume: 1000000,
            isMockData: true // 标记为模拟数据
        };
    }

    /**
     * 获取模拟历史数据（用于测试）
     */
    getMockHistoricalData(period = '5D') {
        const dataPoints = {
            '1D': 78,
            '5D': 390,
            '1M': 20,
            '3M': 60,
            '6M': 120,
            '1Y': 250
        };

        const count = dataPoints[period] || 78;
        const now = Math.floor(Date.now() / 1000);
        const interval = period === '1D' ? 300 : period === '5D' ? 900 : 86400;

        const data = [];
        // 使用用户设置的价格或默认65美元作为基准
        const savedPrice = localStorage.getItem('qld_manual_price');
        let basePrice = savedPrice ? parseFloat(savedPrice) : 65.00;

        for (let i = count; i >= 0; i--) {
            const time = now - (i * interval);
            const randomChange = (Math.random() - 0.5) * 2;

            const open = basePrice;
            const close = basePrice + randomChange;
            const high = Math.max(open, close) + Math.random() * 0.5;
            const low = Math.min(open, close) - Math.random() * 0.5;
            const volume = Math.floor(Math.random() * 1000000) + 500000;

            data.push({
                time: time,
                open: parseFloat(open.toFixed(2)),
                high: parseFloat(high.toFixed(2)),
                low: parseFloat(low.toFixed(2)),
                close: parseFloat(close.toFixed(2)),
                volume: volume
            });

            basePrice = close;
        }

        return data;
    }

    /**
     * 获取特定日期的收盘价
     */
    async getPriceAtDate(date) {
        try {
            const dateObj = new Date(date);
            const timestamp = Math.floor(dateObj.getTime() / 1000);

            const url = `${this.baseUrl}/chart/${this.symbol}?period1=${timestamp}&period2=${timestamp + 86400}&interval=1d`;
            const response = await fetch(url);

            if (!response.ok) {
                throw new Error('无法获取历史价格');
            }

            const data = await response.json();
            const result = data.chart.result[0];

            if (result.indicators.quote[0].close[0]) {
                return result.indicators.quote[0].close[0];
            }

            return null;
        } catch (error) {
            console.error('获取历史价格失败:', error);
            return null;
        }
    }

    /**
     * 手动设置QLD价格
     */
    setManualPrice(price) {
        if (price && price > 0) {
            localStorage.setItem('qld_manual_price', price.toString());
            return true;
        }
        return false;
    }

    /**
     * 获取手动设置的价格
     */
    getManualPrice() {
        const savedPrice = localStorage.getItem('qld_manual_price');
        return savedPrice ? parseFloat(savedPrice) : null;
    }
}

const qldAPI = new QLDAPIClient();
