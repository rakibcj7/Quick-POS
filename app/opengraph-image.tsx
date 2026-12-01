import { ImageResponse } from 'next/og';

export const alt = 'Quick POS by Horin Life — simple point of sale for your shop';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '84px',
          color: '#111827',
          background: 'linear-gradient(135deg, #fff 0%, #f8f8f7 65%, #f0f7e5 100%)',
          fontFamily: 'Arial, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px', marginBottom: '38px' }}>
          <div style={{ width: '64px', height: '64px', borderRadius: '18px', background: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '32px', fontWeight: 700 }}>Q</div>
          <div style={{ fontSize: '27px', fontWeight: 700, color: '#365314' }}>HORIN LIFE</div>
        </div>
        <div style={{ fontSize: '72px', lineHeight: 1.05, fontWeight: 700, letterSpacing: '-2px' }}>Quick POS</div>
        <div style={{ marginTop: '24px', fontSize: '32px', color: '#4b5563' }}>Simple point of sale for your shop</div>
        <div style={{ display: 'flex', gap: '14px', marginTop: '48px', fontSize: '22px', color: '#4d7c0f' }}>
          <span>Products</span><span>·</span><span>Sales</span><span>·</span><span>Customers</span><span>·</span><span>Works offline</span>
        </div>
      </div>
    ),
    size,
  );
}
