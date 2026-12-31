import { z } from 'zod'
import { createPartySchema, partyStatusSchema } from './party'

const memberGenderSchema = z.enum(['MALE', 'FEMALE', 'OTHER'], {
  message: 'Gender must be MALE, FEMALE, or OTHER',
})

const membershipNumberSchema = z
  .string()
  .trim()
  .min(1, 'Membership number is required')
  .max(100, 'Membership number must be at most 100 characters')

const registrationDateSchema = z
  .iso.date('Registration date must be a valid YYYY-MM-DD date')
  .transform((value) => new Date(`${value}T00:00:00.000Z`))

export const createMemberSchema = z
  .object({
    partyId: z.string().trim().min(1, 'Party id is required').optional(),
    party: createPartySchema.optional(),
    membershipNumber: membershipNumberSchema,
    gender: memberGenderSchema,
    registrationDate: registrationDateSchema,
  })
  .superRefine((data, ctx) => {
    if (Boolean(data.partyId) === Boolean(data.party)) {
      ctx.addIssue({
        code: 'custom',
        path: ['partyId'],
        message: 'Provide either partyId or party details, but not both',
      })
    }

    if (data.party?.type === 'ORGANIZATION') {
      ctx.addIssue({
        code: 'custom',
        path: ['party', 'type'],
        message: 'Members must be associated with an individual Party',
      })
    }
  })

export const updateMemberSchema = z
  .object({
    membershipNumber: membershipNumberSchema.optional(),
    gender: memberGenderSchema.optional(),
    registrationDate: registrationDateSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: [],
        message: 'At least one field is required',
      })
    }
  })

export const updateMemberStatusSchema = z.object({
  status: partyStatusSchema,
})

export const listMembersQuerySchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1, 'Page must be at least 1')
    .max(1000000, 'Page must be at most 1000000')
    .default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1, 'Limit must be at least 1')
    .max(100, 'Limit must be at most 100')
    .default(20),
  search: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().trim().min(1).max(200).optional(),
  ),
  status: partyStatusSchema.optional(),
})

export const memberIdParamSchema = z.object({
  id: z.string().trim().min(1, 'Member id is required'),
})

export type CreateMemberInput = z.infer<typeof createMemberSchema>
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>
export type MemberStatus = z.infer<typeof partyStatusSchema>
export type ListMembersQuery = z.infer<typeof listMembersQuerySchema>
