import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = searchParams.get('lat');
  const lon = searchParams.get('lon');

  if (!lat || !lon) {
    return NextResponse.json({ error: 'Missing lat or lon' }, { status: 400 });
  }

  try {
    // Chuyển sang dùng BigDataCloud vì Nominatim đang chặn SSL/IP của máy local (lỗi CERT_HAS_EXPIRED)
    const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=vi`);

    if (!res.ok) {
      throw new Error(`BigDataCloud API responded with ${res.status}`);
    }

    const data = await res.json();

    // Tìm Quận/Huyện từ thông tin mở rộng của BigDataCloud
    const districtObj = data.localityInfo?.informative?.find((i: any) =>
      i.name?.toLowerCase().includes('quận') ||
      i.name?.toLowerCase().includes('huyện') ||
      i.name?.toLowerCase().includes('thành phố') ||
      i.name?.toLowerCase().includes('thị xã')
    );

    // Map lại format cho giống Nominatim để frontend nhận diện được
    const address = {
      city: data.principalSubdivision || data.city || '',
      district: districtObj ? districtObj.name : '',
      quarter: data.locality || '',
      road: ''
    };

    return NextResponse.json({ address });
  } catch (error) {
    console.error('Geocode API error:', error);
    return NextResponse.json({ error: 'Geocoding failed' }, { status: 500 });
  }
}
