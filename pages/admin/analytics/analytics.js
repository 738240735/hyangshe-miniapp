// pages/admin/analytics/analytics.js
Page({
  data: {
    totalUsers: 0,
    totalOrders: 0,
    totalActivities: 0,
    totalHelpPosts: 0,
    recentOrders: [],
    userGrowthChart: {
      onInit: function(canvas, width, height) {
        return {
          canvas: canvas,
          width: width,
          height: height,
          data: {
            xAxis: {
              type: 'category',
              data: ['1月', '2月', '3月', '4月', '5月', '6月']
            },
            yAxis: {
              type: 'value'
            },
            series: [{
              data: [120, 190, 300, 430, 510, 630],
              type: 'line',
              smooth: true,
              areaStyle: {
                color: 'rgba(76, 175, 80, 0.2)'
              },
              lineStyle: {
                color: '#4CAF50'
              }
            }]
          },
          options: {
            tooltip: {
              trigger: 'axis'
            },
            grid: {
              left: '3%',
              right: '4%',
              bottom: '3%',
              containLabel: true
            }
          }
        };
      }
    },
    orderTypeChart: {
      onInit: function(canvas, width, height) {
        return {
          canvas: canvas,
          width: width,
          height: height,
          data: {
            series: [{
              type: 'pie',
              radius: '60%',
              data: [
                {value: 35, name: '家政服务'},
                {value: 25, name: '健康咨询'},
                {value: 20, name: '社区活动'},
                {value: 15, name: '紧急求助'},
                {value: 5, name: '其他'}
              ],
              itemStyle: {
                borderRadius: 5,
                borderColor: '#fff',
                borderWidth: 2
              }
            }]
          },
          options: {
            tooltip: {
              trigger: 'item'
            },
            legend: {
              orient: 'vertical',
              left: 'left'
            }
          }
        };
      }
    }
  },

  onLoad() {
    this.loadAnalyticsData();
  },

  // 加载统计数据
  loadAnalyticsData() {
    wx.showLoading({ title: '加载数据中...' });
    
    // 模拟数据加载
    setTimeout(() => {
      this.setData({
        totalUsers: 1250,
        totalOrders: 890,
        totalActivities: 156,
        totalHelpPosts: 320,
        recentOrders: [
          {
            orderId: '20240101001',
            userName: '张奶奶',
            type: '家政服务',
            amount: 120,
            status: 'completed',
            createTime: '2024-01-01 10:30'
          },
          {
            orderId: '20240101002',
            userName: '李爷爷',
            type: '健康咨询',
            amount: 80,
            status: 'pending',
            createTime: '2024-01-01 11:15'
          },
          {
            orderId: '20240101003',
            userName: '王奶奶',
            type: '社区活动',
            amount: 50,
            status: 'completed',
            createTime: '2024-01-01 09:45'
          },
          {
            orderId: '20240101004',
            userName: '赵爷爷',
            type: '紧急求助',
            amount: 200,
            status: 'completed',
            createTime: '2024-01-01 14:20'
          }
        ]
      });
      
      wx.hideLoading();
    }, 1000);
  },

  // 返回上一页
  goBack() {
    wx.navigateBack();
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadAnalyticsData();
    wx.stopPullDownRefresh();
  }
});