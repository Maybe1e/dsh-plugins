# Hardware Monitor

实时监控本地硬件状态，在长时间运行任务时提供直观的硬件信息面板。

## 功能特性

- **CPU 监控**: 实时显示 CPU 使用率、核心数、负载平均值
- **内存监控**: 显示已用/总内存、使用百分比
- **GPU 监控**: 支持 NVIDIA GPU（通过 nvidia-smi），显示利用率、显存使用、温度
- **温度监控**: 支持系统温度传感器（Windows/Linux/macOS）

## 使用方法

1. 安装插件后，硬件监控面板会自动出现在界面右下角
2. 点击面板可以展开/折叠
3. 面板默认每 2 秒更新一次数据

## 配置选项

在 `cordis.patch.yml` 中可以调整：

- `pollIntervalMs`: 数据刷新间隔（毫秒），默认 2000
- `enabled`: 是否启用监控，默认 true

## 系统要求

- Windows: 支持 wmic 命令获取基本信息
- Linux: 支持 sensors 命令或 /sys/class/thermal
- macOS: 需要安装 osx-cpu-temp（可选）
- NVIDIA GPU: 需要 nvidia-smi 可用

## 注意事项

- 某些指标可能需要管理员权限或特定工具支持
- GPU 监控主要支持 NVIDIA，AMD GPU 支持有限
- 温度数据 availability 取决于系统和硬件支持