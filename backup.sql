--
-- PostgreSQL database dump
--

-- Dumped from database version 17.5
-- Dumped by pg_dump version 17.5

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: machines; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.machines (
    id text NOT NULL,
    name text NOT NULL
);


--
-- Name: operation_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.operation_history (
    id integer NOT NULL,
    operation_id integer NOT NULL,
    action text NOT NULL,
    date timestamp without time zone DEFAULT now() NOT NULL,
    details text
);


--
-- Name: operation_history_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.operation_history_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: operation_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.operation_history_id_seq OWNED BY public.operation_history.id;


--
-- Name: operations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.operations (
    id integer NOT NULL,
    machine_id text NOT NULL,
    type text NOT NULL,
    name text NOT NULL,
    state text,
    intervenant text,
    details text,
    periodicity text,
    duration integer,
    last_intervention timestamp without time zone,
    next_intervention timestamp without time zone,
    stop_date timestamp without time zone,
    start_date timestamp without time zone,
    end_date timestamp without time zone,
    mttr double precision,
    mtri double precision
);


--
-- Name: operations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.operations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: operations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.operations_id_seq OWNED BY public.operations.id;


--
-- Name: operation_history id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.operation_history ALTER COLUMN id SET DEFAULT nextval('public.operation_history_id_seq'::regclass);


--
-- Name: operations id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.operations ALTER COLUMN id SET DEFAULT nextval('public.operations_id_seq'::regclass);


--
-- Data for Name: machines; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.machines (id, name) FROM stdin;
001	MOULEUSE
002	Mono-bloc
003	Machine3
008	m1
009	POO
s	AZER
xd	hx
ààç	JJ
\.


--
-- Data for Name: operation_history; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.operation_history (id, operation_id, action, date, details) FROM stdin;
63	9	Création	2025-08-31 15:39:54.835732	Opération eeeee créée
64	10	Création	2025-08-31 15:46:57.992269	Opération rr créée
65	11	Création	2025-08-31 15:56:36.922122	Opération IIIIIIIIII créée
4	2	Création	2025-08-18 15:00:30.381118	Opération Opercoor créée
66	12	Création	2025-08-31 15:58:02.329897	Opération OPEE créée
67	13	Création	2025-08-31 18:53:04.605516	Opération rrrr créée
68	13	Réalisé par rr	2025-08-31 23:24:43.742319	Opération rrrr marquée comme réalisée
69	13	Réalisé par rr	2025-08-31 23:24:48.72642	Opération rrrr marquée comme réalisée
70	13	Réalisé par rr	2025-08-31 23:25:01.390739	Opération rrrr marquée comme réalisée
71	13	Réalisé par rr	2025-08-31 23:27:22.757515	Opération rrrr marquée comme réalisée
72	13	Modification	2025-08-31 23:27:31.925719	Opération rrrr modifiée
73	13	Réalisé par abdlqadder	2025-08-31 23:27:57.525708	Opération rrrr marquée comme réalisée
74	11	Réalisé par abdlqadder	2025-08-31 23:28:34.08419	Opération IIIIIIIIII marquée comme réalisée
75	13	Réalisé par abdlqadder	2025-08-31 23:29:00.560734	Opération rrrr marquée comme réalisée
76	9	Réalisé par ee	2025-08-31 23:29:12.84882	Opération eeeee marquée comme réalisée
77	12	Réalisé par MOO	2025-08-31 23:35:35.4347	Opération OPEE marquée comme réalisée
78	12	Réalisé par MOO	2025-08-31 23:35:39.596417	Opération OPEE marquée comme réalisée
79	12	Modification	2025-08-31 23:35:42.421316	Opération OPEE modifiée
80	14	Création	2025-09-01 17:38:57.176603	Opération opej créée
81	15	Création	2025-09-01 17:45:00.186448	Opération operaaaai créée
21	6	Création	2025-08-21 23:52:04.177517	Opération zet créée
82	16	Création	2025-09-01 23:12:28.055033	Opération ioemmmmmmmmm créée
84	10	Modification	2025-09-03 23:15:42.664381	Opération rr modifiée
89	14	Réalisé par inconnu	2025-09-04 19:39:48.874916	Opération opej marquée comme réalisée:  no details needes
90	16	Réalisé par inconnu	2025-09-04 19:40:09.095487	Opération ioemmmmmmmmm marquée comme réalisée:  lee
91	14	Réalisé par MOOOOOOOOOOOOOOOOOOOOH	2025-09-04 20:37:45.069455	Opération opej marquée comme réalisée:  no details needes MOOH
92	14	Réalisé par MOOOOOOOOOOOOOOOOOOOOH	2025-09-04 20:38:08.601054	Opération opej marquée comme réalisée:  no details needes
94	14	Réalisé par HHHHHH	2025-09-04 22:11:08.898864	Opération opej marquée comme réalisée:  no details needes NNN
95	14	Modification	2025-09-05 21:18:29.750542	Opération opej modifiée
96	15	Réalisé par inconnu	2025-09-05 21:18:53.461951	Opération operaaaai marquée comme réalisée par inconnu:  GH
97	15	Réalisé par inconnu	2025-09-05 21:18:58.266623	Opération operaaaai marquée comme réalisée par inconnu
98	15	Modification	2025-09-05 21:19:02.375642	Opération operaaaai modifiée
99	16	Réalisé par JJJJJJJ	2025-09-05 21:20:04.07761	Opération ioemmmmmmmmm marquée comme réalisée par JJJJJJJ:  lee FIAT
100	16	Modification	2025-09-06 23:06:22.251132	Opération ioemmmmmmmmm modifiée
\.


--
-- Data for Name: operations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.operations (id, machine_id, type, name, state, intervenant, details, periodicity, duration, last_intervention, next_intervention, stop_date, start_date, end_date, mttr, mtri) FROM stdin;
2	001	corrective	Opercoor	En marche	said	no details	Quotidienne	24	\N	\N	2025-08-17 11:00:00	2025-08-18 07:00:00	2025-08-18 16:00:00	9	20
11	008	preventive	IIIIIIIIII	En marche	abdlqadder	 detallaimllppoooooooooooo	Quotidienne	24	2025-08-31 07:00:00	2025-09-01 07:00:00	\N	\N	\N	\N	\N
13	008	preventive	rrrr	En marche	abdlqadder	hh opeelmmmmmm deeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee	Quotidienne	24	2025-08-31 07:00:00	2025-09-01 07:00:00	\N	\N	\N	\N	\N
9	008	preventive	eeeee	En marche	ee	 eeeeeeeeeeeeeeeeeeeeeeee	Quotidienne	24	2025-08-31 07:00:00	2025-09-01 07:00:00	\N	\N	\N	\N	\N
6	002	corrective	zet	En marche	AZERT		Quotidienne	24	\N	\N	2025-08-21 11:00:00	2025-08-21 13:00:00	2025-08-21 16:00:00	3	2
12	008	corrective	OPEE	En marche	MOO		Quotidienne	24	\N	\N	2025-08-24 08:00:00	2025-08-26 08:00:00	2025-08-31 05:00:00	117	48
10	002	preventive	rr	En marche	ee	\N	Quotidienne	24	2025-08-31 09:00:00	2025-09-01 07:00:00	\N	\N	\N	\N	\N
14	s	preventive	opej	En marche	HHHHHH	no details needes NNN	Quotidienne	24	2025-09-04 05:00:00	2025-09-05 07:00:00	\N	\N	\N	\N	\N
15	008	corrective	operaaaai	En marche			Quotidienne	24	\N	\N	2025-09-01 09:00:00	2025-09-01 21:00:00	2025-09-05 05:00:00	80	12
16	008	preventive	ioemmmmmmmmm	En marche	JJJJJJJ	lee FIAT	Quotidienne	240	2025-09-05 05:00:00	2025-09-15 07:00:00	\N	\N	\N	\N	\N
\.


--
-- Name: operation_history_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.operation_history_id_seq', 100, true);


--
-- Name: operations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.operations_id_seq', 17, true);


--
-- Name: machines machines_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.machines
    ADD CONSTRAINT machines_pkey PRIMARY KEY (id);


--
-- Name: operation_history operation_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.operation_history
    ADD CONSTRAINT operation_history_pkey PRIMARY KEY (id);


--
-- Name: operations operations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.operations
    ADD CONSTRAINT operations_pkey PRIMARY KEY (id);


--
-- Name: operation_history operation_history_operation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.operation_history
    ADD CONSTRAINT operation_history_operation_id_fkey FOREIGN KEY (operation_id) REFERENCES public.operations(id) ON DELETE CASCADE;


--
-- Name: operations operations_machine_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.operations
    ADD CONSTRAINT operations_machine_id_fkey FOREIGN KEY (machine_id) REFERENCES public.machines(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

