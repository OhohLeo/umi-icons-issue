import type { ProLayoutProps } from '@ant-design/pro-components';

const Settings: ProLayoutProps & {
  pwa?: boolean;
  logo?: string;
} = {
  navTheme: 'light',
  layout: 'side',
  contentWidth: 'Fluid',
  splitMenus: false,
  fixedHeader: false,
  fixSiderbar: true,
  colorWeak: false,
  pwa: false,
  logo: '/robeau.svg',
  title: 'Robeau Ltd',
  siderMenuType: 'sub',
  collapsedButtonRender: false,
};

export default Settings;
