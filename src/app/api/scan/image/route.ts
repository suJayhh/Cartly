import { NextRequest, NextResponse } from 'next/server';
import { analyzeCartImage } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { image } = body;

    if (!image) {
      return NextResponse.json(
        { error: 'Image data is required' },
        { status: 400 }
      );
    }

    const result = await analyzeCartImage(image);

    return NextResponse.json(result);
  } catch (error) {
    console.error('Image analyze error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
