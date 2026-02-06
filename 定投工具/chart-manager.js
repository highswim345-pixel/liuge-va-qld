/**
 * 图表管理器 - 管理所有图表的渲染和更新
 */
class ChartManager {
    constructor() {
        this.candlestickChart = null;
        this.historyChart = null;
        this.currentPeriod = '5D';
    }

    /**
     * 初始化K线图
     */
    initCandlestickChart() {
        const container = document.getElementById('candlestickChart');
        if (!container) return;

        // 清空容器
        container.innerHTML = '';

        this.candlestickChart = LightweightCharts.createChart(container, {
            width: container.clientWidth,
            height: 400,
            layout: {
                background: { color: '#ffffff' },
                textColor: '#333'
            },
            grid: {
                vertLines: { color: '#f0f0f0' },
                horzLines: { color: '#f0f0f0' }
            },
            crosshair: {
                mode: LightweightCharts.CrosshairMode.Normal
            },
            rightPriceScale: {
                borderColor: '#e0e0e0'
            },
            timeScale: {
                borderColor: '#e0e0e0',
                timeVisible: true,
                secondsVisible: false
            }
        });

        this.candlestickSeries = this.candlestickChart.addCandlestickSeries({
            upColor: '#48bb78',
            downColor: '#f56565',
            borderUpColor: '#48bb78',
            borderDownColor: '#f56565',
            wickUpColor: '#48bb78',
            wickDownColor: '#f56565'
        });

        // 添加成交量
        this.volumeSeries = this.candlestickChart.addHistogramSeries({
            color: '#667eea',
            priceFormat: {
                type: 'volume'
            },
            priceScaleId: ''
        });

        this.volumeSeries.priceScale().applyOptions({
            scaleMargins: {
                top: 0.8,
                bottom: 0
            }
        });

        // 响应式调整
        window.addEventListener('resize', () => {
            if (this.candlestickChart && container) {
                this.candlestickChart.applyOptions({
                    width: container.clientWidth
                });
            }
        });
    }

    /**
     * 更新K线图数据
     */
    async updateCandlestickChart(period = '5D') {
        this.currentPeriod = period;

        try {
            const data = await qldAPI.getHistoricalData(period);

            if (!data || data.length === 0) {
                console.error('没有获取到K线数据');
                return;
            }

            // 转换数据格式
            const candlestickData = data.map(item => ({
                time: item.time,
                open: item.open,
                high: item.high,
                low: item.low,
                close: item.close
            }));

            const volumeData = data.map(item => ({
                time: item.time,
                value: item.volume,
                color: item.close >= item.open ? 'rgba(72, 187, 120, 0.5)' : 'rgba(245, 101, 101, 0.5)'
            }));

            this.candlestickSeries.setData(candlestickData);
            this.volumeSeries.setData(volumeData);

            // 自动缩放
            this.candlestickChart.timeScale().fitContent();
        } catch (error) {
            console.error('更新K线图失败:', error);
        }
    }

    /**
     * 初始化投资历史图表
     */
    initHistoryChart() {
        const ctx = document.getElementById('historyChart');
        if (!ctx) return;

        if (this.historyChart) {
            this.historyChart.destroy();
        }

        this.historyChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [
                    {
                        label: '累计投入',
                        data: [],
                        borderColor: '#667eea',
                        backgroundColor: 'rgba(102, 126, 234, 0.1)',
                        borderWidth: 2,
                        tension: 0.1,
                        fill: false
                    },
                    {
                        label: '当前市值',
                        data: [],
                        borderColor: '#48bb78',
                        backgroundColor: 'rgba(72, 187, 120, 0.2)',
                        borderWidth: 2,
                        tension: 0.1,
                        fill: true
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                interaction: {
                    mode: 'index',
                    intersect: false
                },
                plugins: {
                    legend: {
                        display: true,
                        position: 'top'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                let label = context.dataset.label || '';
                                if (label) {
                                    label += ': ';
                                }
                                label += '$' + context.parsed.y.toFixed(2);
                                return label;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '$' + value.toLocaleString();
                            }
                        }
                    },
                    x: {
                        ticks: {
                            maxRotation: 45,
                            minRotation: 45
                        }
                    }
                }
            }
        });
    }

    /**
     * 更新投资历史图表
     */
    updateHistoryChart(recordsWithStats) {
        if (!this.historyChart || !recordsWithStats || recordsWithStats.length === 0) {
            return;
        }

        const labels = recordsWithStats.map(r => r.date);
        const cumulativeInvested = recordsWithStats.map(r => r.cumulativeInvested);
        const currentValues = recordsWithStats.map(r => r.currentValueNow);

        this.historyChart.data.labels = labels;
        this.historyChart.data.datasets[0].data = cumulativeInvested;
        this.historyChart.data.datasets[1].data = currentValues;

        this.historyChart.update();
    }

    /**
     * 销毁所有图表
     */
    destroy() {
        if (this.candlestickChart) {
            this.candlestickChart.remove();
            this.candlestickChart = null;
        }

        if (this.historyChart) {
            this.historyChart.destroy();
            this.historyChart = null;
        }
    }
}

const chartManager = new ChartManager();
