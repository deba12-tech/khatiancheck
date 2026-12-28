-- Completely fictional training records. All locality labels are demo labels.
INSERT INTO locations (district,district_bn,block,block_bn,mouza,mouza_bn) VALUES
('Darjeeling (Demo)','দার্জিলিং (নমুনা)','Matigara (Demo)','মাটিগাড়া (নমুনা)','Sample Mouza A','নমুনা মৌজা এ'),
('Jalpaiguri (Demo)','জলপাইগুড়ি (নমুনা)','Rajganj (Demo)','রাজগঞ্জ (নমুনা)','Sample Mouza B','নমুনা মৌজা বি');
INSERT INTO records (location_id,khatian,recorded_on,source) VALUES
(1,'101','2026-01-15','fictional_seed'),(1,'102','2026-01-15','fictional_seed'),(1,'103','2026-01-15','fictional_seed'),
(2,'201','2026-01-15','fictional_seed');
INSERT INTO plots(record_id,dag,plot_area) VALUES (1,'11',100),(1,'12',60),(2,'21',100),(2,'21',100),(3,'31',100),(4,'41',80);
INSERT INTO shares(plot_id,owner_name,owner_address,share,recorded_area) VALUES
(1,'Fictional A','Sample only',0.60,60),(1,'Fictional B','Sample only',0.40,40),(2,'Fictional A','Sample only',0.50,30),
(3,'Fictional C','Sample only',0.50,50),(4,'Fictional D','Sample only',0.25,25),
(5,'Fictional E','Sample only',0.80,80),(5,'Fictional F','Sample only',0.40,35),(6,'Fictional G','Sample only',1,80);
