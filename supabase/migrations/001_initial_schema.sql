-- =====================================================
-- AMOR APP - Schema Completo con RLS
-- =====================================================

-- Extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- TABLA: profiles (perfil de usuario)
-- =====================================================
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  nombre TEXT,
  avatar_url TEXT,
  couple_id UUID,
  couple_code TEXT UNIQUE,
  is_couple_creator BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices
CREATE INDEX idx_profiles_couple_id ON profiles(couple_id);
CREATE INDEX idx_profiles_couple_code ON profiles(couple_code);

-- RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuarios pueden ver su propio perfil"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Usuarios pueden ver perfil de su pareja"
  ON profiles FOR SELECT
  USING (
    couple_id IS NOT NULL AND
    couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuarios pueden actualizar su propio perfil"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Usuarios pueden insertar su propio perfil"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- =====================================================
-- TABLA: couples (parejas - exactamente 2 usuarios)
-- =====================================================
CREATE TABLE couples (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  gift_mode_enabled BOOLEAN DEFAULT false,
  gift_mode_passcode TEXT,
  gift_mode_creator_id UUID REFERENCES auth.users(id)
);

-- RLS
ALTER TABLE couples ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuarios pueden ver su propia pareja"
  ON couples FOR SELECT
  USING (
    id = (SELECT couple_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Creador puede actualizar configuración"
  ON couples FOR UPDATE
  USING (
    id = (SELECT couple_id FROM profiles WHERE id = auth.uid())
  );

-- =====================================================
-- TABLA: memories (recuerdos/cápsulas del tiempo)
-- =====================================================
CREATE TABLE memories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  titulo TEXT NOT NULL,
  nota TEXT,
  fecha_recuerdo DATE NOT NULL,
  open_date DATE,
  ubicacion TEXT,
  ubicacion_lat DECIMAL(10, 8),
  ubicacion_lng DECIMAL(11, 8),
  is_time_capsule BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices
CREATE INDEX idx_memories_couple_id ON memories(couple_id);
CREATE INDEX idx_memories_fecha ON memories(fecha_recuerdo);
CREATE INDEX idx_memories_open_date ON memories(open_date);

-- RLS
ALTER TABLE memories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuarios pueden ver recuerdos de su pareja"
  ON memories FOR SELECT
  USING (
    couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuarios pueden crear recuerdos para su pareja"
  ON memories FOR INSERT
  WITH CHECK (
    couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid()) AND
    created_by = auth.uid()
  );

CREATE POLICY "Usuarios pueden actualizar recuerdos de su pareja"
  ON memories FOR UPDATE
  USING (
    couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuarios pueden eliminar recuerdos de su pareja"
  ON memories FOR DELETE
  USING (
    couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid())
  );

-- =====================================================
-- TABLA: photos (fotos de recuerdos)
-- =====================================================
CREATE TABLE photos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  memory_id UUID NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  uploaded_by UUID NOT NULL REFERENCES auth.users(id),
  storage_path TEXT NOT NULL,
  filename TEXT NOT NULL,
  mime_type TEXT,
  size_bytes INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices
CREATE INDEX idx_photos_memory_id ON photos(memory_id);
CREATE INDEX idx_photos_couple_id ON photos(couple_id);

-- RLS
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuarios pueden ver fotos de su pareja"
  ON photos FOR SELECT
  USING (
    couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuarios pueden subir fotos para su pareja"
  ON photos FOR INSERT
  WITH CHECK (
    couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid()) AND
    uploaded_by = auth.uid()
  );

CREATE POLICY "Usuarios pueden eliminar fotos de su pareja"
  ON photos FOR DELETE
  USING (
    couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid())
  );

-- =====================================================
-- TABLA: photo_ratings (votos de fotos)
-- =====================================================
CREATE TABLE photo_ratings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  photo_id UUID NOT NULL REFERENCES photos(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  is_favorite BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(photo_id, user_id)
);

-- Índices
CREATE INDEX idx_photo_ratings_photo_id ON photo_ratings(photo_id);

-- RLS
ALTER TABLE photo_ratings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuarios pueden ver ratings de fotos de su pareja"
  ON photo_ratings FOR SELECT
  USING (
    photo_id IN (
      SELECT id FROM photos WHERE couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid())
    )
  );

CREATE POLICY "Usuarios pueden votar fotos de su pareja"
  ON photo_ratings FOR INSERT
  WITH CHECK (
    user_id = auth.uid() AND
    photo_id IN (
      SELECT id FROM photos WHERE couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid())
    )
  );

CREATE POLICY "Usuarios pueden actualizar sus propios votos"
  ON photo_ratings FOR UPDATE
  USING (user_id = auth.uid());

-- =====================================================
-- TABLA: missions (misiones)
-- =====================================================
CREATE TABLE missions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  couple_id UUID REFERENCES couples(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  descripcion TEXT,
  categoria TEXT NOT NULL CHECK (categoria IN ('romantica', 'viaje', 'friki', 'casa')),
  dificultad TEXT NOT NULL CHECK (dificultad IN ('S', 'M', 'L')),
  modo TEXT NOT NULL CHECK (modo IN ('solo_yo', 'solo_pareja', 'coop')),
  is_template BOOLEAN DEFAULT false,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices
CREATE INDEX idx_missions_couple_id ON missions(couple_id);
CREATE INDEX idx_missions_categoria ON missions(categoria);
CREATE INDEX idx_missions_is_template ON missions(is_template);

-- RLS
ALTER TABLE missions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuarios pueden ver misiones plantilla"
  ON missions FOR SELECT
  USING (is_template = true);

CREATE POLICY "Usuarios pueden ver misiones de su pareja"
  ON missions FOR SELECT
  USING (
    couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuarios pueden crear misiones para su pareja"
  ON missions FOR INSERT
  WITH CHECK (
    (couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid()) AND created_by = auth.uid())
    OR is_template = true
  );

CREATE POLICY "Usuarios pueden actualizar misiones de su pareja"
  ON missions FOR UPDATE
  USING (
    couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuarios pueden eliminar misiones de su pareja"
  ON missions FOR DELETE
  USING (
    couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid())
  );

-- =====================================================
-- TABLA: mission_completions (completar misiones)
-- =====================================================
CREATE TABLE mission_completions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  mission_id UUID NOT NULL REFERENCES missions(id) ON DELETE CASCADE,
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  completed_by UUID NOT NULL REFERENCES auth.users(id),
  confirmed_by UUID REFERENCES auth.users(id),
  is_confirmed BOOLEAN DEFAULT false,
  completed_at TIMESTAMPTZ DEFAULT NOW(),
  confirmed_at TIMESTAMPTZ
);

-- Índices
CREATE INDEX idx_mission_completions_mission_id ON mission_completions(mission_id);
CREATE INDEX idx_mission_completions_couple_id ON mission_completions(couple_id);
CREATE INDEX idx_mission_completions_completed_at ON mission_completions(completed_at);

-- RLS
ALTER TABLE mission_completions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuarios pueden ver completaciones de su pareja"
  ON mission_completions FOR SELECT
  USING (
    couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuarios pueden completar misiones de su pareja"
  ON mission_completions FOR INSERT
  WITH CHECK (
    couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid()) AND
    completed_by = auth.uid()
  );

CREATE POLICY "Usuarios pueden confirmar misiones coop"
  ON mission_completions FOR UPDATE
  USING (
    couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid())
  );

-- =====================================================
-- TABLA: moods (mood diario)
-- =====================================================
CREATE TABLE moods (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  mood INTEGER NOT NULL CHECK (mood >= 0 AND mood <= 5),
  energia INTEGER NOT NULL CHECK (energia >= 0 AND energia <= 5),
  necesito TEXT CHECK (necesito IN ('abrazo', 'hablar', 'espacio', 'plan', 'sorpresa', 'chill')),
  nota TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, fecha)
);

-- Índices
CREATE INDEX idx_moods_couple_id ON moods(couple_id);
CREATE INDEX idx_moods_fecha ON moods(fecha);
CREATE INDEX idx_moods_user_fecha ON moods(user_id, fecha);

-- RLS
ALTER TABLE moods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuarios pueden ver moods de su pareja"
  ON moods FOR SELECT
  USING (
    couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuarios pueden crear su propio mood"
  ON moods FOR INSERT
  WITH CHECK (
    user_id = auth.uid() AND
    couple_id = (SELECT couple_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuarios pueden actualizar su propio mood"
  ON moods FOR UPDATE
  USING (user_id = auth.uid());

-- =====================================================
-- FUNCIONES AUXILIARES
-- =====================================================

-- Función para generar código de pareja único
CREATE OR REPLACE FUNCTION generate_couple_code()
RETURNS TEXT AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code TEXT := '';
  i INTEGER;
BEGIN
  FOR i IN 1..6 LOOP
    code := code || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  END LOOP;
  RETURN code;
END;
$$ LANGUAGE plpgsql;

-- Función para calcular score bayesiano de fotos
CREATE OR REPLACE FUNCTION calculate_photo_score(photo_uuid UUID)
RETURNS DECIMAL AS $$
DECLARE
  v INTEGER;
  R DECIMAL;
  C DECIMAL;
  m DECIMAL := 1.0;
  fav_count INTEGER;
  fav_bonus DECIMAL;
  score DECIMAL;
BEGIN
  -- Obtener número de ratings y media de la foto
  SELECT COUNT(*), COALESCE(AVG(rating), 0)
  INTO v, R
  FROM photo_ratings
  WHERE photo_id = photo_uuid AND rating IS NOT NULL;

  -- Media global de todos los ratings
  SELECT COALESCE(AVG(rating), 3.0)
  INTO C
  FROM photo_ratings
  WHERE rating IS NOT NULL;

  -- Contar favoritos
  SELECT COUNT(*)
  INTO fav_count
  FROM photo_ratings
  WHERE photo_id = photo_uuid AND is_favorite = true;

  -- Calcular bonus de favoritos
  fav_bonus := 0.25 * fav_count;

  -- Fórmula bayesiana
  IF v = 0 THEN
    score := C + fav_bonus;
  ELSE
    score := (v::DECIMAL / (v + m)) * R + (m / (v + m)) * C + fav_bonus;
  END IF;

  RETURN ROUND(score, 2);
END;
$$ LANGUAGE plpgsql;

-- Función para obtener stats de misiones por usuario
CREATE OR REPLACE FUNCTION get_mission_stats(user_uuid UUID)
RETURNS JSON AS $$
DECLARE
  stats JSON;
BEGIN
  SELECT json_build_object(
    'completadas_semana', (
      SELECT COUNT(*) FROM mission_completions mc
      JOIN missions m ON mc.mission_id = m.id
      WHERE mc.completed_by = user_uuid
      AND mc.completed_at >= NOW() - INTERVAL '7 days'
      AND (m.modo != 'coop' OR mc.is_confirmed = true)
    ),
    'completadas_mes', (
      SELECT COUNT(*) FROM mission_completions mc
      JOIN missions m ON mc.mission_id = m.id
      WHERE mc.completed_by = user_uuid
      AND mc.completed_at >= NOW() - INTERVAL '30 days'
      AND (m.modo != 'coop' OR mc.is_confirmed = true)
    ),
    'completadas_total', (
      SELECT COUNT(*) FROM mission_completions mc
      JOIN missions m ON mc.mission_id = m.id
      WHERE mc.completed_by = user_uuid
      AND (m.modo != 'coop' OR mc.is_confirmed = true)
    ),
    'tasa_coop', (
      SELECT COALESCE(
        ROUND(
          (COUNT(*) FILTER (WHERE is_confirmed = true))::DECIMAL /
          NULLIF(COUNT(*), 0) * 100,
          1
        ),
        0
      )
      FROM mission_completions mc
      JOIN missions m ON mc.mission_id = m.id
      WHERE (mc.completed_by = user_uuid OR mc.confirmed_by = user_uuid)
      AND m.modo = 'coop'
    ),
    'racha_actual', (
      SELECT COUNT(DISTINCT DATE(completed_at))
      FROM (
        SELECT completed_at,
               DATE(completed_at) - ROW_NUMBER() OVER (ORDER BY DATE(completed_at))::int AS grp
        FROM mission_completions mc
        JOIN missions m ON mc.mission_id = m.id
        WHERE mc.completed_by = user_uuid
        AND (m.modo != 'coop' OR mc.is_confirmed = true)
        AND completed_at >= NOW() - INTERVAL '30 days'
      ) sub
      WHERE grp = (
        SELECT DATE(MAX(completed_at)) - ROW_NUMBER() OVER (ORDER BY DATE(MAX(completed_at)))::int
        FROM mission_completions mc2
        JOIN missions m2 ON mc2.mission_id = m2.id
        WHERE mc2.completed_by = user_uuid
        AND (m2.modo != 'coop' OR mc2.is_confirmed = true)
        LIMIT 1
      )
    )
  ) INTO stats;

  RETURN stats;
END;
$$ LANGUAGE plpgsql;

-- Función para obtener stats de mood
CREATE OR REPLACE FUNCTION get_mood_stats(user_uuid UUID, dias INTEGER)
RETURNS JSON AS $$
DECLARE
  stats JSON;
BEGIN
  SELECT json_build_object(
    'mood_promedio', (
      SELECT ROUND(AVG(mood), 1)
      FROM moods
      WHERE user_id = user_uuid
      AND fecha >= CURRENT_DATE - dias
    ),
    'energia_promedio', (
      SELECT ROUND(AVG(energia), 1)
      FROM moods
      WHERE user_id = user_uuid
      AND fecha >= CURRENT_DATE - dias
    ),
    'necesidad_mas_comun', (
      SELECT necesito
      FROM moods
      WHERE user_id = user_uuid
      AND fecha >= CURRENT_DATE - dias
      AND necesito IS NOT NULL
      GROUP BY necesito
      ORDER BY COUNT(*) DESC
      LIMIT 1
    ),
    'dias_registrados', (
      SELECT COUNT(*)
      FROM moods
      WHERE user_id = user_uuid
      AND fecha >= CURRENT_DATE - dias
    )
  ) INTO stats;

  RETURN stats;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- TRIGGER: Crear perfil automáticamente al registrarse
-- =====================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, couple_code)
  VALUES (NEW.id, NEW.email, generate_couple_code());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- =====================================================
-- TRIGGER: Actualizar updated_at
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_memories_updated_at
  BEFORE UPDATE ON memories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_photo_ratings_updated_at
  BEFORE UPDATE ON photo_ratings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =====================================================
-- DATOS SEED: Misiones plantilla
-- =====================================================
INSERT INTO missions (titulo, descripcion, categoria, dificultad, modo, is_template) VALUES
-- Románticas
('Carta de amor sorpresa', 'Escribe una carta de amor a mano y escóndela donde tu pareja la encuentre', 'romantica', 'S', 'solo_yo', true),
('Cena casera especial', 'Prepara la cena favorita de tu pareja con velas y música', 'romantica', 'M', 'solo_yo', true),
('Masaje de 20 minutos', 'Ofrece un masaje relajante sin esperar nada a cambio', 'romantica', 'S', 'solo_yo', true),
('Picnic romántico', 'Organiza un picnic sorpresa en un parque o terraza', 'romantica', 'M', 'coop', true),
-- Viaje
('Escapada de un día', 'Planea una excursión sorpresa a un pueblo cercano', 'viaje', 'L', 'coop', true),
('Tour gastronómico local', 'Descubrid juntos 3 restaurantes nuevos en vuestra ciudad', 'viaje', 'M', 'coop', true),
-- Friki
('Maratón de pelis', 'Elige una saga y vedla toda junta en un fin de semana', 'friki', 'L', 'coop', true),
('Noche de videojuegos', 'Jugad juntos a un videojuego cooperativo mínimo 2 horas', 'friki', 'M', 'coop', true),
('Construir LEGO juntos', 'Montad un set de LEGO entre los dos', 'friki', 'M', 'coop', true),
-- Casa
('Reorganizar un espacio', 'Reorganizad juntos un armario o habitación', 'casa', 'M', 'coop', true);

-- =====================================================
-- DATOS SEED: Recuerdos demo (sin fotos)
-- =====================================================
-- Nota: Estos se insertarán cuando se cree una pareja
-- Los recuerdos demo se añadirán mediante la aplicación

-- =====================================================
-- STORAGE: Políticas para el bucket 'couple-photos'
-- =====================================================
-- NOTA: Ejecutar estas políticas después de crear el bucket en el dashboard

-- INSERT policy
-- CREATE POLICY "Usuarios autenticados pueden subir fotos"
-- ON storage.objects FOR INSERT
-- WITH CHECK (
--   bucket_id = 'couple-photos' AND
--   auth.role() = 'authenticated'
-- );

-- SELECT policy
-- CREATE POLICY "Usuarios pueden ver fotos de su pareja"
-- ON storage.objects FOR SELECT
-- USING (
--   bucket_id = 'couple-photos' AND
--   (storage.foldername(name))[1] = (SELECT couple_id::text FROM profiles WHERE id = auth.uid())
-- );

-- DELETE policy
-- CREATE POLICY "Usuarios pueden eliminar fotos de su pareja"
-- ON storage.objects FOR DELETE
-- USING (
--   bucket_id = 'couple-photos' AND
--   (storage.foldername(name))[1] = (SELECT couple_id::text FROM profiles WHERE id = auth.uid())
-- );
