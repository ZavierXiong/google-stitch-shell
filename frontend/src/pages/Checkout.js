import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Button,
  Radio,
  Divider,
  message,
  Modal,
  Spin,
  Alert,
  Steps,
  Result,
} from 'antd';
import { DollarOutlined, CreditCardOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { loadStripe } from '@stripe/stripe-js';
import paymentService from '../services/paymentService';

const { Step } = Steps;

const stripePromise = loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY);

const Checkout = ({ productId, onComplete }) => {
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [loading, setLoading] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [clientSecret, setClientSecret] = useState('');
  const [currentStep, setCurrentStep] = useState(0);
  const [paymentResult, setPaymentResult] = useState(null);

  useEffect(() => {
    fetchProducts();
    if (productId) {
      const product = products.find(p => p.id === parseInt(productId));
      if (product) {
        setSelectedProduct(product);
        setCurrentStep(1);
      }
    }
  }, [productId, products]);

  const fetchProducts = async () => {
    try {
      const response = await paymentService.getProducts();
      setProducts(response.data.data);
    } catch (error) {
      message.error('获取产品列表失败');
    }
  };

  const handleProductSelect = (product) => {
    setSelectedProduct(product);
    setCurrentStep(1);
  };

  const handleBuyNow = async () => {
    if (!selectedProduct) {
      message.error('请选择产品');
      return;
    }

    setLoading(true);
    try {
      const response = await paymentService.createOrder(selectedProduct.id);
      const { clientSecret, orderId } = response.data.data;

      setClientSecret(clientSecret);
      setCurrentStep(2);
    } catch (error) {
      message.error('创建订单失败');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    setPaymentLoading(true);

    try {
      const stripe = await stripePromise;
      const { error } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: elements.getElement('card'),
          billing_details: {
            name: 'Customer Name',
          },
        },
      });

      if (error) {
        throw error;
      }

      // 发送支付成功确认
      await paymentService.confirmPayment({
        paymentIntentId: clientSecret.split('_')[1],
      });

      setPaymentResult({ success: true, orderId: clientSecret.split('_')[0] });
      setCurrentStep(3);
      message.success('支付成功！');
    } catch (error) {
      setPaymentResult({ success: false, error: error.message });
      setCurrentStep(4);
      message.error('支付失败，请重试');
    } finally {
      setPaymentLoading(false);
    }
  };

  const steps = [
    {
      title: '选择产品',
      content: (
        <div>
          <h2>选择套餐</h2>
          <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
            {products.map((product) => (
              <Col xs={24} sm={12} md={8} key={product.id}>
                <Card
                  hoverable
                  onClick={() => handleProductSelect(product)}
                  style={{
                    cursor: selectedProduct?.id === product.id ? 'pointer' : 'pointer',
                    border: selectedProduct?.id === product.id ? '2px solid #1890ff' : '1px solid #f0f0f0',
                  }}
                >
                  <h3>{product.name}</h3>
                  <p style={{ color: '#52c41a', fontSize: 24, fontWeight: 'bold' }}>
                    ¥{product.price}
                  </p>
                  <p style={{ color: '#3f8600', fontSize: 16 }}>
                    {product.credits} 次使用
                  </p>
                  <Divider />
                  <ul>
                    {product.features?.map((feature, index) => (
                      <li key={index} style={{ marginBottom: 8 }}>
                        ✓ {feature}
                      </li>
                    ))}
                  </ul>
                </Card>
              </Col>
            ))}
          </Row>
        </div>
      ),
    },
    {
      title: '确认订单',
      content: selectedProduct && (
        <Card>
          <h3>{selectedProduct.name}</h3>
          <p>价格: ¥{selectedProduct.price}</p>
          <p>积分: {selectedProduct.credits} 次</p>
          <Divider />
          <Button type="primary" onClick={handleBuyNow} loading={loading}>
            确认订单
          </Button>
        </Card>
      ),
    },
    {
      title: '支付',
      content: clientSecret && (
        <Card>
          <Spin spinning={paymentLoading}>
            <Alert
              message="安全支付"
              description="您的支付信息将通过 Stripe 安全加密传输"
              type="info"
              showIcon
              style={{ marginBottom: 24 }}
            />
            {/* 这里应该集成 Stripe Elements */}
            <div style={{ padding: 16, background: '#f5f5f5', borderRadius: 8 }}>
              <p>信用卡信息输入区域</p>
              <p>实际应用中会使用 Stripe Elements 组件</p>
            </div>
            <Button
              type="primary"
              onClick={handlePayment}
              loading={paymentLoading}
              style={{ marginTop: 16 }}
              block
            >
              确认支付 ¥{selectedProduct?.price}
            </Button>
          </Spin>
        </Card>
      ),
    },
    {
      title: '支付成功',
      content: paymentResult?.success && (
        <Result
          status="success"
          title="支付成功！"
          subTitle={`订单号: ${paymentResult.orderId}`}
          extra={[
            <Button type="primary" key="dashboard" onClick={() => window.location.href = '/dashboard'}>
              返回仪表板
            </Button>,
          ]}
        />
      ),
    },
    {
      title: '支付失败',
      content: paymentResult?.error && (
        <Result
          status="error"
          title="支付失败"
          subTitle={paymentResult.error}
          extra={[
            <Button key="retry" type="primary" onClick={() => setCurrentStep(2)}>
              重试
            </Button>,
            <Button key="cancel" onClick={() => setCurrentStep(1)}>
              重新选择
            </Button>,
          ]}
        />
      ),
    },
  ];

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: 24 }}>
      <Steps current={currentStep} style={{ marginBottom: 32 }}>
        <Step title="选择产品" />
        <Step title="确认订单" />
        <Step title="支付" />
        <Step title="完成" />
      </Steps>

      {steps[currentStep].content}
    </div>
  );
};

export default Checkout;