import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { localDb } from '@/db/index';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('auth_token')?.value;
    
    if (!token) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const payload = await verifyToken(token);
    
    if (!payload) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const user = await localDb
      .select()
      .from(users)
      .where(eq(users.id, payload.userId))
      .get();

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      user: {
        userId: user.id,
        deviceId: user.deviceId,
        primaryStoreId: user.primaryStoreId,
        homeLocation: user.homeLocation,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch profile' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const token = request.cookies.get('auth_token')?.value;
    
    if (!token) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const payload = await verifyToken(token);
    
    if (!payload) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { primaryStoreId, homeLocation } = body;

    // Update user settings
    const updates: { primaryStoreId?: number | null; homeLocation?: string | null } = {};
    
    if (primaryStoreId !== undefined) {
      updates.primaryStoreId = primaryStoreId ? parseInt(primaryStoreId, 10) : null;
    }
    
    if (homeLocation !== undefined) {
      updates.homeLocation = homeLocation; // Store as JSON string "lat,lng"
    }

    if (Object.keys(updates).length > 0) {
      await localDb
        .update(users)
        .set(updates)
        .where(eq(users.id, payload.userId));
    }

    // Fetch updated user
    const user = await localDb
      .select()
      .from(users)
      .where(eq(users.id, payload.userId))
      .get();

    return NextResponse.json({
      success: true,
      user: {
        userId: user?.id,
        deviceId: user?.deviceId,
        primaryStoreId: user?.primaryStoreId,
        homeLocation: user?.homeLocation,
        createdAt: user?.createdAt
      }
    });
  } catch (error) {
    console.error('Update settings error:', error);
    return NextResponse.json(
      { error: 'Failed to update settings' },
      { status: 500 }
    );
  }
}
