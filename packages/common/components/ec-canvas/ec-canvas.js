// components/ec-canvas/ec-canvas.js
import * as echarts from './echarts';

let ctx;

Component({
  properties: {
    canvasId: {
      type: String,
      value: 'ec-canvas'
    },
    ec: {
      type: Object
    }
  },

  data: {
    isLoaded: false,
    isDisposed: false
  },

  ready() {
    if (!this.data.ec) {
      console.warn('组件需绑定 ec 变量');
      return;
    }

    if (!this.data.ec.lazyLoad) {
      this.init();
    }
  },

  methods: {
    init(callback) {
      const version = wx.getSystemInfoSync().SDKVersion;
      const canUseNewCanvas = this.compareVersion(version, '2.9.0') >= 0;
      
      if (canUseNewCanvas) {
        this.initByNewWay(callback);
      } else {
        this.initByOldWay(callback);
      }
    },

    initByNewWay(callback) {
      const query = wx.createSelectorQuery().in(this);
      query.select('.ec-canvas').fields({ node: true, size: true }).exec((res) => {
        const canvasNode = res[0].node;
        this.canvasNode = canvasNode;
        
        const canvasId = this.data.canvasId;
        const ctx = canvasNode.getContext('2d');
        
        const canvas = {
          width: res[0].width,
          height: res[0].height,
          node: canvasNode,
          getContext: () => ctx
        };

        if (typeof callback === 'function') {
          this.chart = callback(canvas, res[0].width, res[0].height, wx.getSystemInfoSync().pixelRatio);
        } else if (this.data.ec && typeof this.data.ec.onInit === 'function') {
          this.chart = this.data.ec.onInit(canvas, res[0].width, res[0].height, wx.getSystemInfoSync().pixelRatio);
        }
      });
    },

    initByOldWay(callback) {
      this.ctx = wx.createCanvasContext(this.data.canvasId, this);
      const canvas = {
        width: 0,
        height: 0,
        getContext: () => this.ctx
      };

      const query = wx.createSelectorQuery().in(this);
      query.select('.ec-canvas').boundingClientRect((res) => {
        if (!res) {
          console.error('无法获取 canvas 尺寸');
          return;
        }
        
        canvas.width = res.width;
        canvas.height = res.height;

        if (typeof callback === 'function') {
          this.chart = callback(canvas, res.width, res.height, wx.getSystemInfoSync().pixelRatio);
        } else if (this.data.ec && typeof this.data.ec.onInit === 'function') {
          this.chart = this.data.ec.onInit(canvas, res.width, res.height, wx.getSystemInfoSync().pixelRatio);
        }
      }).exec();
    },

    canvasToTempFilePath(opt) {
      if (!opt.canvasId) {
        opt.canvasId = this.data.canvasId;
      }

      if (this.canvasNode) {
        opt.canvas = this.canvasNode;
      }

      return wx.canvasToTempFilePath(opt, this);
    },

    getChart() {
      return new Promise((resolve, reject) => {
        if (this.chart) {
          resolve(this.chart);
        } else {
          // 如果图表还没初始化，等待一段时间再试
          setTimeout(() => {
            if (this.chart) {
              resolve(this.chart);
            } else {
              reject(new Error('图表初始化失败'));
            }
          }, 500);
        }
      });
    },

    compareVersion(v1, v2) {
      v1 = v1.split('.');
      v2 = v2.split('.');
      const len = Math.max(v1.length, v2.length);

      while (v1.length < len) {
        v1.push('0');
      }
      while (v2.length < len) {
        v2.push('0');
      }

      for (let i = 0; i < len; i++) {
        const num1 = parseInt(v1[i]);
        const num2 = parseInt(v2[i]);

        if (num1 > num2) {
          return 1;
        } else if (num1 < num2) {
          return -1;
        }
      }

      return 0;
    }
  }
});
