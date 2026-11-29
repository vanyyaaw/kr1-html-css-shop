const orderDialog = document.querySelector('#order-info');
const openOrderDialog = document.querySelector('#open-order-info');

openOrderDialog.addEventListener('click', () => {
  orderDialog.showModal();
});
