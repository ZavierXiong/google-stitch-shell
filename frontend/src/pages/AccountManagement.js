import React, { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Button,
  Modal,
  Form,
  Input,
  Select,
  Upload,
  message,
  Space,
  Tag,
  Statistic,
  Row,
  Col,
  Divider,
  Tooltip,
} from 'antd';
import {
  PlusOutlined,
  CloudUploadOutlined,
  DeleteOutlined,
  EditOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ExclamationCircleOutlined,
} from '@ant-design/icons';
import accountService from '../services/accountService';

const { Option } = Select;
const { TextArea } = Input;

const AccountManagement = () => {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [form] = Form.useForm();
  const [stats, setStats] = useState({});
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchAccounts();
    fetchStats();
  }, []);

  const fetchAccounts = async () => {
    setLoading(true);
    try {
      const response = await accountService.getAccounts();
      setAccounts(response.data.data);
    } catch (error) {
      message.error('获取账号列表失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await accountService.getAccountStats();
      setStats(response.data.data);
    } catch (error) {
      console.error('获取统计信息失败:', error);
    }
  };

  const handleImport = async (values) => {
    setLoading(true);
    try {
      const response = await accountService.importAccounts(values.accounts);
      message.success(`导入成功: ${response.data.data.success} 个`);
      fetchAccounts();
      fetchStats();
      setModalVisible(false);
      form.resetFields();
    } catch (error) {
      message.error('导入失败');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除这个账号吗？',
      onOk: async () => {
        try {
          await accountService.deleteAccount(id);
          message.success('删除成功');
          fetchAccounts();
          fetchStats();
        } catch (error) {
          message.error('删除失败');
        }
      },
    });
  };

  const handleFileUpload = async (file) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await accountService.importAccountsFromFile(formData);
      message.success('文件导入成功');
      fetchAccounts();
      fetchStats();
    } catch (error) {
      message.error('文件导入失败');
    } finally {
      setUploading(false);
    }
  };

  const columns = [
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email',
      render: (text) => (
        <Tooltip title={text}>
          <span style={{ maxWidth: 200, display: 'inline-block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {text}
          </span>
        </Tooltip>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const statusMap = {
          active: { color: 'green', icon: <CheckCircleOutlined />, text: '正常' },
          busy: { color: 'orange', icon: <ExclamationCircleOutlined />, text: '使用中' },
          disabled: { color: 'red', icon: <CloseCircleOutlined />, text: '禁用' },
          maintenance: { color: 'blue', icon: <ExclamationCircleOutlined />, text: '维护中' },
        };
        const config = statusMap[status] || statusMap.disabled;
        return (
          <Tag color={config.color} icon={config.icon}>
            {config.text}
          </Tag>
        );
      },
    },
    {
      title: '最后使用',
      dataIndex: 'last_used',
      key: 'last_used',
      render: (text) => text ? new Date(text).toLocaleString() : '从未使用',
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (text) => new Date(text).toLocaleString(),
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Button
            type="link"
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDelete(record.id)}
          >
            删除
          </Button>
        </Space>
      ),
    },
  ];

  const uploadProps = {
    name: 'file',
    accept: '.csv,.xlsx,.xls',
    beforeUpload: () => false,
    showUploadList: false,
    onChange: (info) => {
      if (info.file) {
        handleFileUpload(info.file);
      }
    },
  };

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1>账号管理</h1>
        <p>管理您的 Google 账号池</p>
      </div>

      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic title="总账号数" value={stats.total || 0} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic title="正常账号" value={stats.byStatus?.active || 0} valueStyle={{ color: '#3f8600' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic title="使用中" value={stats.byStatus?.busy || 0} valueStyle={{ color: '#fa8c16' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic title="最近活跃" value={stats.recentActive || 0} valueStyle={{ color: '#1890ff' }} />
          </Card>
        </Col>
      </Row>

      <Card
        title="账号列表"
        extra={
          <Space>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setModalVisible(true)}
            >
              导入账号
            </Button>
            <Upload {...uploadProps}>
              <Button icon={<CloudUploadOutlined />} uploading={uploading}>
                上传文件
              </Button>
            </Upload>
          </Space>
        }
      >
        <Table
          columns={columns}
          dataSource={accounts}
          loading={loading}
          rowKey="id"
          pagination={{
            pageSize: 10,
            showTotal: (total) => `共 ${total} 条`,
          }}
        />
      </Card>

      {/* 导入账号弹窗 */}
      <Modal
        title="导入账号"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form form={form} layout="vertical" onFinish={handleImport}>
          <Form.Item
            name="accounts"
            label="账号列表"
            rules={[{ required: true, message: '请输入账号列表' }]}
            extra="每行一个账号，格式：邮箱,密码"
          >
            <TextArea
              rows={10}
              placeholder="example1@gmail.com,password123&#10;example2@gmail.com,password456"
            />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={loading}>
                导入
              </Button>
              <Button onClick={() => setModalVisible(false)}>
                取消
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default AccountManagement;