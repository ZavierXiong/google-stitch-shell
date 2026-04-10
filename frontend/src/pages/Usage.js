import React, { useState, useEffect } from 'react';
import {
  Card,
  Button,
  Alert,
  Typography,
  Space,
  Row,
  Col,
  Spin,
  Modal,
  message,
  Divider,
} from 'antd';
import { PlayCircleOutlined, StopOutlined, ClockCircleOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

const Usage = () => {
  const [loading, setLoading] = useState(false);
  const [activeSession, setActiveSession] = useState(null);
  const [usageStats, setUsageStats] = useState({
    totalUsage: 0,
    successfulUsage: 0,
    failedUsage: 0,
  });
  const [credits, setCredits] = useState(0);

  useEffect(() => {
    fetchCredits();
    fetchUsageStats();
  }, []);

  const fetchCredits = async () => {
    try {
      const response = await usageService.checkCredits();
      setCredits(response.data.data.remaining);
    } catch (error) {
      message.error('获取余额失败');
    }
  };

  const fetchUsageStats = async () => {
    try {
      const response = await usageService.getUsageStats();
      setUsageStats(response.data.data.stats);
    } catch (error) {
      message.error('获取使用统计失败');
    }
  };

  const startUsage = async () => {
    if (credits <= 0) {
      message.error('余额不足，请先购买额度');
      return;
    }

    setLoading(true);
    try {
      const response = await usageService.startUsage();
      setActiveSession(response.data.data);
      message.success('开始使用成功');
    } catch (error) {
      message.error(error.message || '开始使用失败');
    } finally {
      setLoading(false);
    }
  };

  const stopUsage = async () => {
    if (!activeSession) return;

    setLoading(true);
    try {
      const response = await usageService.stopUsage(activeSession.sessionId);
      message.success(`使用结束，时长：${response.data.data.duration} 秒`);
      setActiveSession(null);
      fetchCredits();
      fetchUsageStats();
    } catch (error) {
      message.error('停止使用失败');
    } finally {
      setLoading(false);
    }
  };

  const renderStitchInterface = () => {
    return (
      <Card title="Google Stitch" style={{ height: '600px' }}>
        <div style={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#f5f5f5',
          border: '2px dashed #d9d9d9',
          borderRadius: '8px',
        }}>
          <PlayCircleOutlined style={{ fontSize: 48, color: '#1890ff' }} />
          <p style={{ marginTop: 16, color: '#666' }}>
            {activeSession ? '使用中...' : '等待开始使用'}
          </p>
          {activeSession && (
            <Space direction="vertical" style={{ marginTop: 24 }}>
              <Text>会话ID: {activeSession.sessionId}</Text>
              <Text>开始时间: {new Date(activeSession.startTime).toLocaleTimeString()}</Text>
            </Space>
          )}
        </div>
      </Card>
    );
  };

  return (
    <div>
      <Title level={2}>开始使用 Google Stitch</Title>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <Card>
            <Title level={4}>
              <ClockCircleOutlined style={{ marginRight: 8 }} />
              使用统计
            </Title>
            <Row gutter={16}>
              <Col span={12}>
                <Statistic title="总使用次数" value={usageStats.totalUsage} />
              </Col>
              <Col span={12}>
                <Statistic title="成功次数" value={usageStats.successfulUsage} />
              </Col>
            </Row>
            <Divider />
            <Row gutter={16}>
              <Col span={12}>
                <Statistic title="失败次数" value={usageStats.failedUsage} />
              </Col>
              <Col span={12}>
                <Statistic title="成功率" value={usageStats.totalUsage > 0 ? (usageStats.successfulUsage / usageStats.totalUsage * 100).toFixed(1) : 0} suffix="%" />
              </Col>
            </Row>
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Title level={4}>
              <DollarOutlined style={{ marginRight: 8 }} />
              账户余额
            </Title>
            <Statistic
              value={credits}
              suffix="次"
              valueStyle={{ color: credits > 0 ? '#3f8600' : '#ff4d4f' }}
            />
            {credits <= 5 && credits > 0 && (
              <Alert
                message="余额不足"
                description="您的余额即将用完，请及时充值"
                type="warning"
                showIcon
                style={{ marginTop: 16 }}
              />
            )}
            {credits === 0 && (
              <Alert
                message="余额不足"
                description="请先购买额度"
                type="error"
                showIcon
                style={{ marginTop: 16 }}
              />
            )}
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Title level={4}>操作</Title>
            <Space direction="vertical" style={{ width: '100%' }}>
              {activeSession ? (
                <Button
                  type="primary"
                  danger
                  size="large"
                  block
                  icon={<StopOutlined />}
                  onClick={stopUsage}
                  loading={loading}
                >
                  停止使用
                </Button>
              ) : (
                <Button
                  type="primary"
                  size="large"
                  block
                  icon={<PlayCircleOutlined />}
                  onClick={startUsage}
                  loading={loading}
                  disabled={credits <= 0}
                >
                  开始使用
                </Button>
              )}
              <Button
                onClick={() => window.location.href = '/purchase'}
                disabled={credits > 10}
              >
                购买额度
              </Button>
            </Space>
          </Card>
        </Col>
      </Row>

      {renderStitchInterface()}

      <Modal
        title="使用说明"
        open={!activeSession}
        onCancel={() => Modal.destroyAll()}
        footer={null}
        width={600}
      >
        <Typography>
          <p>1. 点击"开始使用"按钮开始会话</p>
          <p>2. 每次使用将消耗 1 次额度</p>
          <p>3. 使用结束后请及时点击"停止使用"</p>
          <p>4. 超时未自动停止将消耗相应额度</p>
          <Divider />
          <p>当前支持的功能：</p>
          <ul>
            <li>基本的 Google Stitch 使用</li>
            <li>多账号自动轮换</li>
            <li>使用时长统计</li>
            <li>错误处理和重试</li>
          </ul>
        </Typography>
      </Modal>
    </div>
  );
};

const Statistic = ({ title, value, suffix, valueStyle }) => {
  return (
    <div>
      <Text type="secondary" style={{ fontSize: 14 }}>{title}</Text>
      <div style={{ fontSize: 24, fontWeight: 'bold', ...valueStyle }}>
        {value}{suffix}
      </div>
    </div>
  );
};

export default Usage;