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

    console.log('[scan/image] Calling analyzeCartImage...');
    const result = await analyzeCartImage(image);
    console.log('[scan/image] Result:', JSON.stringify(result));

    return NextResponse.json(result);
  } catch (error) {
    console.error('[scan/image] Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: 'Internal server error', details: message },
      { status: 500 }
    );
  }
}
