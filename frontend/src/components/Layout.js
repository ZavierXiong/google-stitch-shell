import React from 'react';
import { Layout as AntLayout, Menu, Avatar, Dropdown, Badge } from 'antd';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  DashboardOutlined,
  PlayCircleOutlined,
  ShoppingCartOutlined,
  HistoryOutlined,
  UserOutlined,
  LogoutOutlined,
  SettingOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { useSelector } from 'react-redux';

const { Header, Sider, Content } = AntLayout;

const Layout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);

  const menuItems = [
    {
      key: '/dashboard',
      icon: <DashboardOutlined />,
      label: '仪表板',
    },
    {
      key: '/usage',
      icon: <PlayCircleOutlined />,
      label: '开始使用',
      badge: user?.stats?.remainingCredits > 0,
    },
    {
      key: '/purchase',
      icon: <ShoppingCartOutlined />,
      label: '购买额度',
    },
    {
      key: '/accounts',
      icon: <TeamOutlined />,
      label: '账号管理',
    },
    {
      key: '/history',
      icon: <HistoryOutlined />,
      label: '使用记录',
    },
  ];

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人资料',
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: '设置',
    },
    {
      type: 'divider',
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: () => {
        navigate('/login');
      },
    },
  ];

  const handleMenuClick = ({ key }) => {
    navigate(key);
  };

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      <Header style={{ display: 'flex', alignItems: 'center', padding: '0 24px' }}>
        <div style={{ color: 'white', fontSize: '20px', fontWeight: 'bold' }}>
          Google Stitch Shell
        </div>
      </Header>
      <AntLayout>
        <Sider width={200} theme="light">
          <Menu
            mode="inline"
            selectedKeys={[location.pathname]}
            items={menuItems}
            onClick={handleMenuClick}
            style={{ height: '100%', borderRight: 0 }}
          />
        </Sider>
        <Layout style={{ padding: 0 }}>
          <Content style={{ margin: '24px', minHeight: 280 }}>
            <Outlet />
          </Content>
        </Layout>
      </AntLayout>
      {user && (
        <Dropdown
          menu={{ items: userMenuItems }}
          placement="bottomRight"
          arrow
        >
          <div style={{ cursor: 'pointer', padding: '0 24px' }}>
            <Avatar icon={<UserOutlined />} />
            <span style={{ marginLeft: 8 }}>{user.username}</span>
            {user.stats?.remainingCredits > 0 && (
              <Badge
                count={user.stats.remainingCredits}
                style={{ marginLeft: 8 }}
              />
            )}
          </div>
        </Dropdown>
      )}
    </AntLayout>
  );
};

export default Layout;