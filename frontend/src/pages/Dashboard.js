import React from 'react';
import { Card, Row, Col, Statistic, Progress, List, Typography } from 'antd';
import {
  DollarOutlined,
  ClockCircleOutlined,
  TrophyOutlined,
  RocketOutlined,
} from '@ant-design/icons';

const { Title, Text } = Typography;

const Dashboard = () => {
  const userStats = {
    remainingCredits: 50,
    totalUsage: 120,
    monthlyUsage: 80,
    maxMonthlyCredits: 200,
  };

  const features = [
    {
      title: '免费体验',
      description: '新用户可获得 10 次免费使用机会',
      icon: <TrophyOutlined style={{ color: '#1890ff' }} />,
    },
    {
      title: '快速启动',
      description: '一键开始使用 Google Stitch',
      icon: <RocketOutlined style={{ color: '#52c41a' }} />,
    },
    {
      title: '实时统计',
      description: '查看详细的使用记录和分析',
      icon: <ClockCircleOutlined style={{ color: '#fa8c16' }} />,
    },
    {
      title: '安全可靠',
      description: '多重保护机制，确保账号安全',
      icon: <DollarOutlined style={{ color: '#722ed1' }} />,
    },
  ];

  const recentUsage = [
    { id: 1, date: '2024-01-10 14:30', duration: '15分钟', status: '成功' },
    { id: 2, date: '2024-01-10 10:15', duration: '8分钟', status: '成功' },
    { id: 3, date: '2024-01-09 16:45', duration: '22分钟', status: '成功' },
  ];

  return (
    <div>
      <Title level={2}>仪表板</Title>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="剩余次数"
              value={userStats.remainingCredits}
              suffix="次"
              valueStyle={{ color: '#3f8600' }}
              prefix={<DollarOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="总使用次数"
              value={userStats.totalUsage}
              suffix="次"
              valueStyle={{ color: '#1890ff' }}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="本月使用"
              value={userStats.monthlyUsage}
              suffix="次"
              valueStyle={{ color: '#722ed1' }}
            />
            <Progress
              percent={(userStats.monthlyUsage / userStats.maxMonthlyCredits) * 100}
              size="small"
              strokeColor="#722ed1"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="成功率"
              value={96}
              suffix="%"
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={16}>
          <Card title="功能特性" style={{ height: '100%' }}>
            <List
              grid={{ gutter: 16, xs: 1, sm: 2, md: 2 }}
              dataSource={features}
              renderItem={item => (
                <List.Item>
                  <Card size="small">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {item.icon}
                      <div>
                        <Text strong>{item.title}</Text>
                        <br />
                        <Text type="secondary">{item.description}</Text>
                      </div>
                    </div>
                  </Card>
                </List.Item>
              )}
            />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="最近使用记录">
            <List
              dataSource={recentUsage}
              renderItem={item => (
                <List.Item>
                  <List.Item.Meta
                    title={item.date}
                    description={`时长: ${item.duration} - 状态: ${item.status}`}
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;