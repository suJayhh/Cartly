import { NextRequest, NextResponse } from 'next/server';
import { createToken } from '@/lib/auth';
import { localDb } from '@/db/index';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'crypto';

export async function POST(request: NextRequest) {
  try {
    const { deviceId } = await request.json();
    
    if (!deviceId) {
      return NextResponse.json(
        { error: 'deviceId is required' },
        { status: 400 }
      );
    }

    // Find user by deviceId
    let user = await localDb
      .select()
      .from(users)
      .where(eq(users.deviceId, deviceId))
      .get();

    if (!user) {
      // Create new user with UUID as id
      const id = randomUUID();
      const now = new Date();
      
      await localDb.insert(users).values({
        id,
        deviceId,
        createdAt: now
      });
      
      user = { id, deviceId, primaryStoreId: null, homeLocation: null, createdAt: now };
    }

    // Generate JWT with user id
    const token = await createToken({ userId: user.id, deviceId: user.deviceId });

    // Set cookie and return response
    const response = NextResponse.json({
      success: true,
      user: {
        userId: user.id,
        deviceId: user.deviceId,
        createdAt: user.createdAt
      }
    });

    response.cookies.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60, // 30 days
      path: '/'
    });

    return response;
  } catch (error) {
    console.error('Device login error:', error);
    return NextResponse.json(
      { error: 'Authentication failed' },
      { status: 500 }
    );
  }
}
