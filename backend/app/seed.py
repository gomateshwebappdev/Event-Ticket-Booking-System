from app.database import run_sql


def ensure_event_schema():
    run_sql("ALTER TABLE events ADD COLUMN IF NOT EXISTS description TEXT")
    run_sql("ALTER TABLE events ADD COLUMN IF NOT EXISTS image_url TEXT")
    run_sql("ALTER TABLE events ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'active'")
    run_sql("ALTER TABLE events ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP")


def seed_events():
    ensure_event_schema()
    seed_sql = r"""
INSERT INTO events (
    event_code, event_name, venue, category, event_date,
    ticket_price, total_seats, seats_available, description, image_url, status
) VALUES
('EVT001','Neon Music Festival','Mumbai, India','Music','2027-01-16 19:30',899,120,120,'Three stages, international artists and an immersive night of electronic and live music.','https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=900&auto=format&fit=crop','active'),
('EVT002','Champions League','Bengaluru, India','Sports','2027-02-20 20:00',1200,240,240,'Experience an elite football championship night with an electric crowd.','https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=900&auto=format&fit=crop','active'),
('EVT003','Live Rock Concert','Pune, India','Concert','2027-02-28 18:00',750,80,80,'A powerful live rock show featuring celebrated acts.','https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=900&auto=format&fit=crop','active'),
('EVT004','Midnight Jazz Session','Goa, India','Music','2027-03-12 21:00',650,50,50,'A sophisticated late-night jazz performance beside the coast.','https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=900&auto=format&fit=crop','active'),
('EVT005','Future Forward Expo','Delhi, India','Festival','2027-03-25 10:00',550,300,300,'Explore future technology, innovation and cultural performances.','https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=900&auto=format&fit=crop','active'),
('EVT006','International Football','Chennai, India','Sports','2027-04-05 17:00',950,180,180,'Watch two leading teams compete in an international showcase.','https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=900&auto=format&fit=crop','active'),
('EVT007','Bollywood Live Night','Hyderabad, India','Concert','2027-04-18 20:30',1100,220,220,'A spectacular Bollywood music and cinematic production.','https://images.unsplash.com/photo-1506157786151-b8491531f063?w=900&auto=format&fit=crop','active'),
('EVT008','Sunset EDM Festival','Goa, India','Festival','2027-05-03 17:00',1800,400,400,'Dance across sunset stages with headline DJs.','https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=900&auto=format&fit=crop','active'),
('EVT009','Cricket Masters Cup','Ahmedabad, India','Sports','2027-05-16 19:00',1450,350,350,'High-stakes cricket with world-class players.','https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=900&auto=format&fit=crop','active'),
('EVT010','Classical Symphony','Kolkata, India','Music','2027-06-06 18:30',700,90,90,'An elegant orchestral evening of celebrated compositions.','https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=900&auto=format&fit=crop','active'),
('EVT011','Comedy Spotlight','Mumbai, India','Comedy','2027-06-21 20:00',600,140,140,'A premium comedy showcase with sharp, original performances.','https://images.unsplash.com/photo-1527224538127-2104bb71c51b?w=900&auto=format&fit=crop','active'),
('EVT012','Food & Culture Fair','Jaipur, India','Festival','2027-07-04 12:00',450,500,500,'Explore regional cuisine, craft, music and culture.','https://images.unsplash.com/photo-1523905330026-b8bd1f5f320e?w=900&auto=format&fit=crop','active'),
('EVT013','Marathon 2027','Delhi, India','Sports','2027-07-18 06:00',500,600,600,'Join runners across the country for a professionally managed city marathon.','https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=900&auto=format&fit=crop','active'),
('EVT014','Indie Artist Showcase','Bengaluru, India','Concert','2027-08-08 19:00',800,100,100,'Discover independent talent in an intimate live setting.','https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=900&auto=format&fit=crop','active'),
('EVT015','Digital Creator Summit','Pune, India','Conference','2027-08-29 10:30',1250,260,260,'A practical gathering for creators, marketers and entrepreneurs.','https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=900&auto=format&fit=crop','active'),
('EVT016','Grand Tennis Open','Chandigarh, India','Sports','2027-09-12 16:30',1350,175,175,'World-class tennis with premium courtside hospitality.','https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?w=900&auto=format&fit=crop','active')
ON CONFLICT (event_code) DO NOTHING
"""
    run_sql(seed_sql)
