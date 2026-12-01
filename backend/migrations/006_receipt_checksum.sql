ALTER TABLE diplomas
ADD registry_checksum varchar(64) NULL
	CHECK (registry_checksum IS NULL OR registry_checksum ~ '^[0-9a-f]{64}$');
