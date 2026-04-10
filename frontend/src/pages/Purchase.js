import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Button, Typography, Divider, message } from 'antd';
import { CreditCardOutlined, MobileOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import Checkout from './Checkout';
import paymentService from '../services/paymentService';

const { Title, Text } = Typography;

const Purchase = () => {
  const navigate = useNavigate();
  const [view, setView] = useState('plans'); // 'plans' or 'checkout'
  const [selectedProductId, setSelectedProductId] = useState(null);

  useEffect(() => {
    // 获取产品列表
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await paymentService.getProducts();
      if (response.data && response.data.data) {
        // 设置选中的产品为最便宜的
        if (response.data.data.length > 0) {
          setSelectedProductId(response.data.data[0].id);
        }
      }
    } catch (error) {
      message.error('获取产品列表失败');
    }
  };

  const handleBuyNow = (productId) => {
    setSelectedProductId(productId);
    setView('checkout');
  };

  const handleBackToPlans = () => {
    setView('plans');
  };

  const plans = [
    {
      id: 1,
      name: '基础版',
      price: 29.9,
      credits: 100,
      features: ['100次使用', '基础功能', '邮件支持'],
      popular: false,
    },
    {
      id: 2,
      name: '专业版',
      price: 59.9,
      credits: 300,
      features: ['300次使用', '优先使用', '高级功能', '专属客服'],
      popular: true,
    },
    {
      id: 3,
      name: '企业版',
      price: 99.9,
      credits: 1000,
      features: ['1000次使用', '无限优先', '定制功能', '24/7支持', 'API访问'],
      popular: false,
    },
  ];

  if (view === 'checkout') {
    return (
      <div>
        <div style={{ marginBottom: 24, display: 'flex', alignItems: 'center' }}>
          <Button icon={<MobileOutlined />} onClick={handleBackToPlans} style={{ marginRight: 16 }}>
            ← 返回
          </Button>
          <Title level={2}>支付订单</Title>
        </div>
        <Checkout
          productId={selectedProductId}
          onComplete={() => navigate('/dashboard')}
        />
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={2}>购买额度</Title>
        <Text type="secondary">
          选择适合您的套餐，享受更好的服务体验
        </Text>
      </div>

      <Row gutter={[16, 16]}>
        {plans.map((plan, index) => (
          <Col xs={24} sm={8} key={plan.id}>
            <Card
              hoverable
              style={{
                height: '100%',
                position: 'relative',
              }}
              cover={
                <div style={{
                  padding: '24px',
                  background: plan.popular ? '#f0f9ff' : '#fafafa',
                  textAlign: 'center',
                }}>
                  <Title level={3} style={{ marginBottom: 8 }}>
                    {plan.name}
                    {plan.popular && (
                      <span style={{
                        background: '#1890ff',
                        color: 'white',
                        padding: '2px 8px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        marginLeft: 8
                      }}>
                        最受欢迎
                      </span>
                    )}
                  </Title>
                  <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
                    ¥{plan.price}
                  </Text>
                  <Title level={2} style={{ color: '#3f8600' }}>
                    {plan.credits}次
                  </Title>
                </div>
              }
              actions={[
                <Button
                  type={plan.popular ? 'primary' : 'default'}
                  block
                  onClick={() => handleBuyNow(plan.id)}
                >
                  立即购买
                </Button>,
              ]}
            >
              <div style={{ padding: '0 16px 16px' }}>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {plan.features.map((feature, idx) => (
                    <li key={idx} style={{ marginBottom: 8, display: 'flex', alignItems: 'center' }}>
                      <span style={{ color: '#52c41a', marginRight: 8 }}>✓</span>
                      <Text>{feature}</Text>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Card style={{ marginTop: 24, textAlign: 'center' }}>
        <Title level={4}>
          <CreditCardOutlined style={{ marginRight: 8 }} />
          安全支付
        </Title>
        <Text>
          我们使用 Stripe 提供安全的支付服务，支持信用卡、借记卡等多种支付方式
        </Text>
      </Card>
    </div>
  );
};

export default Purchase;