import { adminPath, adminRoute, isAdminHost } from '../admin/host';

describe('admin host routing', () => {
  it('maps every path on admin.suqly.com into the /admin app', () => {
    expect(adminRoute('admin.suqly.com', '/')).toEqual({ type: 'rewrite', pathname: '/admin' });
    expect(adminRoute('admin.suqly.com', '/users/7')).toEqual({ type: 'rewrite', pathname: '/admin/users/7' });
    expect(adminRoute('admin.suqly.com:443', '/login')).toEqual({ type: 'rewrite', pathname: '/admin/login' });
    expect(adminRoute('admin.suqly.com', '/admin/users')).toEqual({ type: 'next' });
  });

  it('hides /admin on the public site', () => {
    expect(adminRoute('suqly.com', '/admin')).toEqual({ type: 'not-found' });
    expect(adminRoute('suqly.com', '/admin/login')).toEqual({ type: 'not-found' });
    expect(adminRoute('www.suqly.com', '/admin/users')).toEqual({ type: 'not-found' });
    expect(adminRoute('suqly.com', '/administration-jobs')).toEqual({ type: 'next' });
    expect(adminRoute('suqly.com', '/listings')).toEqual({ type: 'next' });
  });

  it('keeps /admin on localhost for development', () => {
    expect(adminRoute('localhost:3000', '/admin')).toEqual({ type: 'next' });
  });

  it('honours a configured admin host', () => {
    expect(isAdminHost('panel.example.com', 'panel.example.com')).toBe(true);
    expect(adminRoute('panel.example.com', '/users', 'panel.example.com')).toEqual({ type: 'rewrite', pathname: '/admin/users' });
  });

  it('builds links for either host', () => {
    expect(adminPath('', '/users')).toBe('/users');
    expect(adminPath('', '/')).toBe('/');
    expect(adminPath('/admin', '/')).toBe('/admin');
    expect(adminPath('/admin', '/users/7')).toBe('/admin/users/7');
  });
});
