-- DuckDB. Run beside raw.csv. Preserve repeated lines: source has no unique line ID.
create temp table history as
select trim(InvoiceNo) inv,upper(trim(StockCode)) sku,upper(trim(Description)) descr,
InvoiceDate dt, CustomerID::bigint buyer,trim(Country) country, Quantity qty,
cast(UnitPrice as decimal(16,4))*Quantity amount
from read_csv('raw.csv', header=true, auto_detect=false, delim=',', quote='"', escape='"', columns={
'InvoiceNo':'VARCHAR', 'StockCode':'VARCHAR', 'Description':'VARCHAR', 'Quantity':'BIGINT',
'InvoiceDate':'TIMESTAMP', 'UnitPrice':'DECIMAL(16,4)', 'CustomerID':'BIGINT', 'Country':'VARCHAR'})
where UnitPrice>0 and Quantity<>0 and InvoiceDate<'2011-12-01' and InvoiceNo is not null;
create temp table tx as
with firsts as (select buyer,min(dt::date) first_day from history where amount>0 group by buyer),
base as (select *,strftime(dt,'%m %b') as mon,strftime(dt,'%w %a') as dow,
greatest(amount,0) gross,greatest(-amount,0) cr
from history left join firsts using(buyer) where dt>='2011-01-01')
select *,case when buyer is null then 'Unknown' when date_trunc('month',first_day)=date_trunc('month',dt) then 'New' else 'Returning' end cohort
from base;
create temp table monthly as
with a as (select mon,sum(amount) net,sum(gross) sales,sum(cr) credits,
count(distinct inv) filter(amount>0) orders,sales/orders aov,
count(distinct buyer) filter(amount>0 and cohort='New') fresh,
count(distinct buyer) filter(amount>0 and cohort='Returning') returning_buyers
from tx group by mon)
select *,net-lag(net) over w change_net,(orders-lag(orders) over w)*lag(aov) over w volume_effect,
orders*(aov-lag(aov) over w) basket_effect,lag(credits) over w-credits credit_effect
from a window w as (order by mon) order by mon;
create temp table products as
with p as (select sku,mode(descr order by descr) product,sum(amount) net,sum(gross) sales,sum(cr) credits,
sum(amount) filter(mon='11 Nov') nov,sum(amount) filter(mon='10 Oct') oct_sales
from tx where regexp_matches(sku,'^[0-9]{5}[A-Z]*$') group by sku)
select *,case
when regexp_matches(product,'CHRISTMAS|XMAS|SANTA|ADVENT') then 'Christmas'
when regexp_matches(product,'BAG|PURSE|WALLET') then 'Bags and purses'
when regexp_matches(product,'CANDLE|LIGHT|LANTERN') then 'Lighting'
when regexp_matches(product,'CAKE|MUG|CUP|BOWL|TEA |KITCHEN|PLATE|TRAY|GLASS|CUTLERY|BAKING') then 'Kitchen and table'
when regexp_matches(product,'BUNTING|PARTY|BALLOON|PAPER CHAIN') then 'Party'
when regexp_matches(product,'HEART|FRAME|CLOCK|MIRROR|DOORMAT|CUSHION|DECORATION') then 'Home accents'
else 'Unclassified' end AS "family" from p order by net desc,sku;
create temp table families as select "family",sum(net) net,sum(sales) sales,sum(credits) credits,
sum(coalesce(nov,0)-coalesce(oct_sales,0)) growth from products group by "family" order by net desc;
create temp table accounts as select buyer,sum(amount) net,count(distinct inv) filter(amount>0) orders,
row_number() over(order by sum(amount) desc,buyer) pos from tx where buyer is not null group by buyer;
create temp table exposure as select sum(net) known,sum(net) filter(pos<=1) biggest,sum(net) filter(pos<=10) ten,
sum(net) filter(pos<=50) fifty,count(*) filter(orders>1) repeaters,count(*) filter(orders=1) single_buyers,
sum(net) filter(orders>1) repeat_net from accounts;
copy (select case when country in (select country from tx group by country order by count(*) desc,country limit 8) then country else 'Other' end as Market,mon as "Month",dow as "Day",sum(gross) Sales,sum(cr) Credits from tx group by 1,2,3 order by 1,2,3) to 'Ledger.csv' (header);


create temp table rfm as
with people as (
select buyer, date_diff('day',max(dt::date) filter(gross>0),date '2011-12-01') recency,
count(distinct inv) filter(gross>0) frequency,sum(amount) monetary
from tx where buyer is not null group by buyer having frequency>0)
select *,case when recency>90 and frequency>=2 and monetary>=1000 then 'At risk'
when recency<=45 and frequency>=4 and monetary>=1000 then 'Core'
when frequency=1 and recency<=45 then 'First order'
when frequency=1 then 'Lapsed single'
when recency<=90 then 'Developing' else 'Dormant' end segment
from people;
create temp table groupsummary as select segment,count(*) buyers, sum(monetary) revenue,median(recency) gap_days,median(frequency) orders from rfm group by segment order by revenue desc;
create temp table retention as
with buyers as (select distinct buyer,month(first_day) cohort,month(dt) active from tx where year(first_day)=2011 and gross>0)
select cohort,active-cohort age,count(*) customers from buyers group by all order by 1,2;
create temp table item_month as select sku,month(dt) as period_id,sum(tx.amount) net from tx join products using(sku) group by all;
create temp table itemprofile as select sku,count(distinct inv) filter(gross>0) purchases,count(distinct buyer) filter(gross>0) customers,sum(qty) filter(gross>0) units from tx join products using(sku) group by sku;

