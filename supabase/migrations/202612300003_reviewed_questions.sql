-- Promote the three reviewed V1 records in databases seeded before this review.
with reviewed (id, legacy_id, reference_url) as (
  values
    (3, 'annale-03', 'https://pages.nist.gov/800-63-4/sp800-63b.html'),
    (12, 'annale-18', 'https://csrc.nist.gov/pubs/fips/186-5/final'),
    (20, 'annale-54', 'https://www.economie.gouv.fr/bercy-decode/les-bons-reflexes-avoir-pour-eviter-la-desinformation')
), updated as (
  update public.question_bank as bank
  set version = 2,
      payload = bank.payload || jsonb_build_object(
        'version', 2,
        'correctionStatus', 'proposee',
        'scoringMode', 'exact_set',
        'referenceUrls', coalesce(bank.payload->'referenceUrls', '[]'::jsonb) || jsonb_build_array(reviewed.reference_url)
      )
  from reviewed
  where bank.id = reviewed.id
    and bank.legacy_id = reviewed.legacy_id
    and bank.version = 1
    and bank.payload->>'scoringMode' = 'review_only'
    and bank.payload->>'correctionStatus' = 'interpretation_a_verifier'
  returning bank.id, bank.version, bank.payload
)
insert into public.question_versions (question_id, version, payload)
select id, version, payload from updated;
