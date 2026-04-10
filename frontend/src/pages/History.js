import React from 'react';
import { Card, Table, Tag, Space, Typography } from 'antd';

const { Title } = Typography;

const History = () => {
  const columns = [
    {
      title: '日期时间',
      dataIndex: 'date',
      key: 'date',
    },
    {
      title: '使用时长',
      dataIndex: 'duration',
      key: 'duration',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={status === '成功' ? 'green' : 'red'}>
          {status}
        </Tag>
      ),
    },
  ];

  const data = [
    {
      key: '1',
      date: '2024-01-10 14:30',
      duration: '15分钟',
      status: '成功',
    },
    {
      key: '2',
      date: '2024-01-10 10:15',
      duration: '8分钟',
      status: '成功',
    },
    {
      key: '3',
      date: '2024-01-09 16:45',
      duration: '22分钟',
      status: '成功',
    },
    {
      key: '4',
      date: '2024-01-09 09:20',
      duration: '5分钟',
      status: '失败',
    },
  ];

  return (
    <div>
      <Title level={2}>使用记录</Title>

      <Card>
        <Table
          columns={columns}
          dataSource={data}
          pagination={{
            pageSize: 10,
            showTotal: (total) => `共 ${total} 条记录`,
          }}
        />
      </Card>
    </div>
  );
};

export default History;