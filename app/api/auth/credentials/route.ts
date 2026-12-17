import { NextRequest, NextResponse } from 'next/server'
import { Pool } from 'pg'
import crypto from 'crypto'

export const dynamic = 'force-dynamic'

const connectionString =
  process.env.SUPABASE_DB_URL ||
  process.env.DB_URL?.replace(/^jdbc:/, '') ||
  'postgresql://postgres.uerbqswgxsinayfyntsm:Aqwzsx%20126002@aws-1-eu-west-3.pooler.supabase.com:5432/postgres'

const pool = new Pool({
  connectionString: connectionString.replace(/^jdbc:/, ''),
  ssl: { rejectUnauthorized: false },
  max: 3,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 8000,
})

const DEFAULT_JWT_SECRET = '404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970'
const JWT_EXPIRATION_SECONDS = 7 * 24 * 60 * 60 // 7 days

function getJwtKeyBytes(): Buffer {
  const secretBase64 = process.env.JWT_SECRET || DEFAULT_JWT_SECRET
  return Buffer.from(secretBase64, 'base64')
}

function generateCompatibleJwt(username: string): string {
  const keyBytes = getJwtKeyBytes()
  const nowSeconds = Math.floor(Date.now() / 1000)
  const expSeconds = nowSeconds + JWT_EXPIRATION_SECONDS

  const header = Buffer.from(JSON.stringify({ alg: 'HS384' })).toString('base64url')
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      iat: nowSeconds,
      exp: expSeconds,
    })
  ).toString('base64url')

  const signingInput = `${header}.${payload}`
  const signature = crypto.createHmac('sha384', keyBytes).update(signingInput).digest('base64url')

  return `${signingInput}.${signature}`
}

function verifyAndDecodeToken(req: NextRequest): { sub: string } | null {
  const authHeader = req.headers.get('authorization') || ''
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const cookieToken = req.cookies.get('admin_token')?.value || ''
  const rawToken = (bearerToken || cookieToken).trim()

  if (!rawToken) return null

  try {
    const cleanToken = decodeURIComponent(rawToken).replace(/^Bearer\s+/i, '').trim()
    const parts = cleanToken.split('.')
    if (parts.length !== 3) return null

    const [headerB64, payloadB64, signatureB64] = parts
    const keyBytes = getJwtKeyBytes()

    const headerJson = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'))
    const algMap: Record<string, string> = {
      HS256: 'sha256',
      HS384: 'sha384',
      HS512: 'sha512',
    }
    const hmacAlg = algMap[headerJson?.alg] || 'sha384'

    const expectedSig = crypto
      .createHmac(hmacAlg, keyBytes)
      .update(`${headerB64}.${payloadB64}`)
      .digest('base64url')

    const sigBuf = Buffer.from(signatureB64)
    const expBuf = Buffer.from(expectedSig)
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null
    }

    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'))
    if (!payload?.sub || typeof payload.sub !== 'string') return null
    if (payload.exp && typeof payload.exp === 'number' && Date.now() >= payload.exp * 1000) {
      return null
    }

    return { sub: payload.sub }
  } catch {
    return null
  }
}

// GET: Récupère les informations du compte administrateur connecté
export async function GET(req: NextRequest) {
  const session = verifyAndDecodeToken(req)
  if (!session) {
    return NextResponse.json({ error: 'Session expirée ou non autorisée.' }, { status: 401 })
  }

  try {
    const res = await pool.query(
      `SELECT id, username, email, role
       FROM admins
       WHERE LOWER(username) = LOWER($1)
       LIMIT 1`,
      [session.sub]
    )

    if (res.rows.length === 0) {
      return NextResponse.json({ error: 'Compte administrateur introuvable.' }, { status: 404 })
    }

    const admin = res.rows[0]
    return NextResponse.json({
      id: admin.id,
      username: admin.username,
      email: admin.email || '',
      role: admin.role || 'ROLE_ADMIN',
    })
  } catch (err) {
    console.error('[Credentials GET] Error:', err)
    return NextResponse.json({ error: 'Impossible de charger les informations du compte.' }, { status: 500 })
  }
}

// PUT: Met à jour l'identifiant, l'email et/ou le mot de passe de l'administrateur connecté
export async function PUT(req: NextRequest) {
  const session = verifyAndDecodeToken(req)
  if (!session) {
    return NextResponse.json({ error: 'Session expirée ou non autorisée.' }, { status: 401 })
  }

  try {
    const body = await req.json().catch(() => null)
    const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : ''
    const newUsernameRaw = typeof body?.newUsername === 'string' ? body.newUsername.trim() : ''
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : ''
    const newEmailRaw = typeof body?.email === 'string' ? body.email.trim() : undefined

    if (!currentPassword) {
      return NextResponse.json(
        { error: 'Veuillez saisir votre mot de passe actuel pour confirmer la modification.' },
        { status: 400 }
      )
    }

    // 1. Vérifier le compte existant et le mot de passe actuel
    const currentRes = await pool.query(
      `SELECT id, username, email, role,
              (password = extensions.crypt($2, password)) AS is_valid
       FROM admins
       WHERE LOWER(username) = LOWER($1)
       LIMIT 1`,
      [session.sub, currentPassword]
    )

    if (currentRes.rows.length === 0) {
      return NextResponse.json({ error: 'Compte administrateur introuvable.' }, { status: 404 })
    }

    const adminRow = currentRes.rows[0]
    if (!adminRow.is_valid) {
      return NextResponse.json(
        { error: 'Le mot de passe actuel est incorrect.' },
        { status: 401 }
      )
    }

    const targetUsername = newUsernameRaw || adminRow.username
    const targetEmail = newEmailRaw !== undefined ? newEmailRaw : (adminRow.email || '')

    if (targetUsername.length < 3 || targetUsername.length > 50) {
      return NextResponse.json(
        { error: "L'identifiant doit contenir entre 3 et 50 caractères." },
        { status: 400 }
      )
    }

    if (!/^[a-zA-Z0-9._@-]+$/.test(targetUsername)) {
      return NextResponse.json(
        { error: "L'identifiant ne peut contenir que des lettres, chiffres, points, tirets, underscores ou @." },
        { status: 400 }
      )
    }

    if (newPassword && newPassword.length < 6) {
      return NextResponse.json(
        { error: 'Le nouveau mot de passe doit contenir au moins 6 caractères.' },
        { status: 400 }
      )
    }

    // 2. Vérifier l'unicité du nouvel identifiant s'il a changé
    if (targetUsername.toLowerCase() !== adminRow.username.toLowerCase()) {
      const dupRes = await pool.query(
        `SELECT id FROM admins WHERE LOWER(username) = LOWER($1) AND id <> $2 LIMIT 1`,
        [targetUsername, adminRow.id]
      )
      if (dupRes.rows.length > 0) {
        return NextResponse.json(
          { error: 'Cet identifiant est déjà utilisé par un autre compte.' },
          { status: 409 }
        )
      }
    }

    // 3. Appliquer la mise à jour en base de données (BCrypt compatible Spring Boot)
    let updatedRes
    if (newPassword) {
      updatedRes = await pool.query(
        `UPDATE admins
         SET username = $1,
             email = $2,
             password = extensions.crypt($3, extensions.gen_salt('bf', 10))
         WHERE id = $4
         RETURNING id, username, email, role`,
        [targetUsername, targetEmail, newPassword, adminRow.id]
      )
    } else {
      updatedRes = await pool.query(
        `UPDATE admins
         SET username = $1,
             email = $2
         WHERE id = $3
         RETURNING id, username, email, role`,
        [targetUsername, targetEmail, adminRow.id]
      )
    }

    const updatedAdmin = updatedRes.rows[0]
    const freshToken = generateCompatibleJwt(updatedAdmin.username)

    const response = NextResponse.json({
      success: true,
      token: freshToken,
      username: updatedAdmin.username,
      email: updatedAdmin.email || '',
      role: updatedAdmin.role || 'ROLE_ADMIN',
      message: 'Vos identifiants ont été mis à jour avec succès.',
    })

    response.cookies.set('admin_token', freshToken, {
      path: '/',
      maxAge: JWT_EXPIRATION_SECONDS,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      httpOnly: false,
    })

    return response
  } catch (err: any) {
    console.error('[Credentials PUT] Error:', err)
    return NextResponse.json(
      { error: err?.message || 'Erreur interne lors de la mise à jour des identifiants.' },
      { status: 500 }
    )
  }
}
