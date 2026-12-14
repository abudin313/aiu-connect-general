
REVOKE EXECUTE ON FUNCTION public.is_enrolled(UUID, UUID) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_course_free(UUID) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_course_owner(UUID, UUID) FROM anon, authenticated;
